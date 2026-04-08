import { Server, Socket } from "socket.io";
import { createServer } from "http";
import * as dgram from 'dgram';
import * as crypto from 'crypto';
import Simulator from "./core/Simulator.js";

import UvaPadova_T1DMS from "./core/models/UvaPadova_T1DMS.js";
import IdealCGM from "./core/sensors/IdealCGM.js";
import StaticInsulinPump from "./core/actuators/StaticInsulinPump.js";
import Oref0 from "./core/controllers/Oref0.js";

const httpServer = createServer();

const io = new Server(httpServer, {
    cors: { origin: "*" }
});

const AES_KEY = crypto.randomBytes(32);

let currentLevel: 1 | 2 | 3 = 1
let lastPacketTime: number = 0

function validatePacket(msg: Buffer): { valid: boolean, glucose: number | null, reason?: string } {
    if (msg.length < 9) 
        return { valid: false, glucose: null, reason: "Packet too short" }

    const isMacValid =
        msg[0] === 0xAA && msg[1] === 0xBB &&
        msg[2] === 0xCC && msg[3] === 0xDD &&
        msg[4] === 0xEE && msg[5] === 0xFF
    if (!isMacValid)
        return { valid: false, glucose: null, reason: "Invalid MAC address" }

    const isUuidValid = msg[6] === 0x2A && msg[7] === 0x18
    if (!isUuidValid)
        return { valid: false, glucose: null, reason: "Invalid UUID" }

    const glucose = msg[8]

    if (currentLevel === 1)
        return { valid: true, glucose }

    if (currentLevel >= 2) {
        if (msg.length < 10)
            return { valid: false, glucose: null, reason: "Missing checksum byte" }
        let checksum = 0
        for (let i = 0; i < 9; i++) checksum ^= msg[i]
        if (checksum !== msg[9]) {
            return { valid: false, glucose: null, reason: `Checksum mismatch` }
        }
    }

    if (currentLevel === 3) {
        if (msg.length !== 41)
            return { valid: false, glucose: null, reason: "L3 packet incorrect length (expected 41 bytes)" }

        const header = msg.subarray(0,8);
        const iv = msg.subarray(8, 20);
        const ciphertext = msg.subarray(20,25);
        const authTag = msg.subarray(25,41);

        try {
            const decipher = crypto.createDecipheriv('aes-256-gcm', AES_KEY, iv);
            decipher.setAAD(header);
            decipher.setAuthTag(authTag);

            const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]);
            const glucoseL3 = decrypted.readUInt8(0);
            const timestamp = decrypted.readUInt32BE(1);

            if (timestamp <= lastPacketTime) {
                return { valid: false, glucose: null, reason: `Replay attack detected (TS ${timestamp} <= ${lastPacketTime})`};

            }
            lastPacketTime = timestamp;
            return { valid: true, glucose: glucoseL3 };

        } catch (e) {
            return { valid: false, glucose: null, reason: "Decryption failed: tampered payload or bad key"};            

        }
    }

    return { valid: true, glucose }
}

const sensorTransmitter = dgram.createSocket('udp4')

const pumpReceiver = dgram.createSocket('udp4')
pumpReceiver.on('message', (msg: Buffer) => {
    const result = validatePacket(msg)
    if (result.valid && result.glucose !== null) {
        console.log(`[CTF L${currentLevel}] Valid packet: glucose=${result.glucose}`)
        sim.lastRadioGlucose = result.glucose
    } else {
        console.log(`[CTF L${currentLevel}] Rejected: ${result.reason}`)
    }
})
pumpReceiver.bind(9999, "0.0.0.0", () => {
    console.log('[CTF] UDP receiver listening on port 0.0.0.0:9999')
})

function createConfiguredSimulator(): Simulator {
    const s = new Simulator()
    const FIVE_MIN_MS = 5 * 60 * 1000
    const startTime = new Date(Math.ceil(Date.now() / FIVE_MIN_MS) * FIVE_MIN_MS)
    const endTime = new Date(startTime.getTime() + (10 * 60 * 60 * 1000))

    s.setPatient(new UvaPadova_T1DMS())
    s.setSensor(new IdealCGM())
    s.setActuator(new StaticInsulinPump())
    s.setController(new Oref0())

    s.setOptions({
        t0: startTime,
        tmax: endTime,
        dt: 5
    })

    s.onData((data) => {
        console.log(`[SIM] Glucose: ${data.glucose} at ${data.timestamp}`)

        const wireValue = Math.max(0, Math.min(255, Math.round(data.glucose)))
        const packet = Buffer.from([
            0xAA, 0xBB, 0xCC, 0xDD, 0xEE, 0xFF,
            0x2A, 0x18,
            wireValue
        ])
        sensorTransmitter.send(packet, 9999, 'attacker')

        io.emit("PUMP_DATA", data)
    })

    return s
}

let sim = createConfiguredSimulator()
let simRunning = false
let restartRequested = false

async function startSimulation(): Promise<void> {
    if (simRunning) return
    simRunning = true
    restartRequested = false
    sim = createConfiguredSimulator()
    lastPacketTime = 0

    try {
        await sim.runSimulation()
    } catch (e) {
        console.error("Simulation crashed", e)
    } finally {
        simRunning = false
        if (restartRequested) {
            restartRequested = false
            void startSimulation()
        }
    }
}

function requestRestart(reason: string): void {
    console.log(`[SIM] Restart requested: ${reason}`)
    restartRequested = true
    sim.stopSimulation()
    if (!simRunning) {
        void startSimulation()
    }
}

io.on("connection", (socket: Socket) => {
console.log("GUI connected via WebSocket")

    socket.on("SET_LEVEL", (data: { level: 1 | 2 | 3 }) => {
        currentLevel = data.level
        lastPacketTime = 0
        console.log(`[CTF] Level set to ${currentLevel}`)
        requestRestart(`level changed to ${currentLevel}`)
    })

    socket.on("RESTART_SIM", () => {
        requestRestart("frontend button")
    })

    if (!simRunning) {
        console.log("Starting simulation")
        void startSimulation()
    } else {
        console.log("GUI reconnected, simulation already running.")
    }
        
})

httpServer.listen(3000, "0.0.0.0", () => {
    console.log("Backend bridge active on  0.0.0.0:3000");
})
