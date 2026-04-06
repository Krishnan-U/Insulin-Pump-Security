import { Server, Socket } from "socket.io";
import { createServer } from "http";
import * as dgram from 'dgram';
import Simulator from "./core/Simulator.js";

import UvaPadova_T1DMS from "./core/models/UvaPadova_T1DMS.js";
import IdealCGM from "./core/sensors/IdealCGM.js";
import StaticInsulinPump from "./core/actuators/StaticInsulinPump.js";
import BasalBolus from "./core/controllers/BasalBolus.js";

const httpServer = createServer();

const io = new Server(httpServer, {
    cors: { origin: "*" }
});

let currentLevel: 1 | 2 | 3 = 1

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
       "temp"
    }

    return { valid: true, glucose }
}

const sensorTransmitter = dgram.createSocket('udp4')

let sim = createConfiguredSimulator()
let simRunning = false

function createConfiguredSimulator(): Simulator {
    const s = new Simulator()

    s.setPatient(new UvaPadova_T1DMS())
    s.setSensor(new IdealCGM())
    s.setActuator(new StaticInsulinPump())
    s.setController(new BasalBolus())

    const startTime = new Date()
    const endTime = new Date(startTime.getTime() + (10 * 60 * 60 * 1000))
    s.setOptions({ t0: startTime, tmax: endTime, dt: 5 })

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

const pumpReceiver = dgram.createSocket('udp4')
pumpReceiver.on('message', (msg: Buffer) => {
    const result = validatePacket(msg)
    if (result.valid && result.glucose !== null) {
        console.log(`[CTF L${currentLevel}] Valid packet: glucose=${result.glucose}`)
        sim.lastRadioGlucose = result.glucose
    } else {
        console.warn(`[CTF L${currentLevel}] Rejected: ${result.reason}`)
    }
})
pumpReceiver.bind(9999, "0.0.0.0", () => {
    console.log('[CTF] UDP receiver listening on port 0.0.0.0:9999')
})

function startSimulationIfNeeded() {
    if (simRunning) {
        return
    }

    sim = createConfiguredSimulator()
    console.log("Starting simulation")
    simRunning = true

    void sim.runSimulation()
        .then(() => {
            console.log("Simulation finished")
        })
        .catch((e) => {
            console.error("Simulation crashed", e)
        })
        .finally(() => {
            simRunning = false
            console.log("Simulation stopped; new connections can start it again.")
        })
}

io.on("connection", (socket: Socket) => {
    console.log("GUI connected via WebSocket")

    socket.on("SET_LEVEL", (data: { level: 1 | 2 | 3 }) => {
        currentLevel = data.level
        console.log(`[CTF] Level set to ${currentLevel}`)
    })

    socket.on("RESTART_SIM", () => {
        if (simRunning) {
            console.log("[CTF] Restart requested, but simulation is already running.")
            return
        }

        console.log("[CTF] Manual restart requested from GUI.")
        startSimulationIfNeeded()
    })

    if (!simRunning) {
        startSimulationIfNeeded()
    } else {
        console.log("GUI reconnected, simulation already running.")
    }
        
})

httpServer.listen(3000, "0.0.0.0", () => {
    console.log("Backend bridge active on  0.0.0.0:3000");
})
