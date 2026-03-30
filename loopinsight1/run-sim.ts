import * as dgram from 'dgram';

import Simulator from "./src/core/Simulator.js";

import Patient from './src/core/models/UvaPadova_T1DMS.js';
import Sensor from './src/core/sensors/IdealCGM.js';
import Pump from './src/core/actuators/StaticInsulinPump.js';
import Controller from './src/core/controllers/Oref0.js';

const sim = new Simulator();

sim.setPatient(new Patient());
sim.setSensor(new Sensor());
sim.setController(new Controller());
sim.setActuator(new Pump());

const receiver = dgram.createSocket('udp4');

receiver.on('message', (msg, rinfo) => {
    if (msg.length >= 9) {
        const isMacValid = msg[0]===0xAA && msg[1]===0xBB && msg[2]===0xCC && msg[3]===0xDD && msg[4]===0xEE && msg[5]===0xFF;

        const isUuidValid = msg[6]===0x2A && msg[7]===0x18;

        if (isMacValid && isUuidValid) {
            const newGlucose = msg[8];

            console.log(`\nNew Glucose Value: ${newGlucose}`)

            sim.lastRadioGlucose = newGlucose;
        }
    } 
});

receiver.bind(8888, '0.0.0.0', () => {
    console.log("Pump BLE Radio active and listening for CGM DATA on port 8888.");
    console.log("Pump MAC Address: AA:BB:CC:DD:EE:FF");
});

console.log("Starting Simulation");

sim.runSimulation()