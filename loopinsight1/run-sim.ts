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

console.log("Starting Simulation");

sim.runSimulation();