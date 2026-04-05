import { Server, Socket } from "socket.io";
import { createServer } from "http";
import Simulator from "./core/Simulator.js";

import UvaPadova_T1DMS from "./core/models/UvaPadova_T1DMS.js";
import IdealCGM from "./core/sensors/IdealCGM.js";
import StaticInsulinPump from "./core/actuators/StaticInsulinPump.js";
import BasalBolus from "./core/controllers/BasalBolus.js";

const httpServer = createServer();

const io = new Server(httpServer, {
    cors: { origin: "*" }
});

const sim = new Simulator();

const startTime = new Date();
const endTime = new Date(startTime.getTime() + (10 * 60 * 60 * 1000));

sim.setPatient(new UvaPadova_T1DMS());
sim.setSensor(new IdealCGM());
sim.setActuator(new StaticInsulinPump());
sim.setController(new BasalBolus());

sim.setOptions({
    t0: startTime,
    tmax: endTime,
    dt: 5
})

sim.onData((data) => {
    console.log(`Testing if Pump is emitting glucose values: ${data.glucose} at ${data.timestamp}`);
    io.emit("PUMP_DATA", data);
});

io.on("connection", (socket: Socket) => {
    console.log("GUI connected via WebSocket");
    console.log("Starting simulation");

    try {
        sim.runSimulation();
    } catch (e) {
        console.error("Simulation crashed", e)
    }
    
});

httpServer.listen(3000, "0.0.0.0", () => {
    console.log("Backend bridge active on  0.0.0.0:3000");
})
