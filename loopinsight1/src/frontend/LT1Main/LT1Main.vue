<script lang="ts">
/** 
 * This file is part of LoopInsighT1, an open source tool to
 * simulate closed-loop glycemic control in type 1 diabetes.
 * Distributed under the MIT software license.
 * See https://lt1.org for further information.
 */

import { io } from 'socket.io-client'
import { defineComponent, toRaw } from 'vue'
import { defaults } from 'chart.js'
import ControllerSelection from './ControllerSelection.vue'
import VirtualPatientSelection from './VirtualPatientSelection.vue'
import SensorSelection from './SensorSelection.vue'
import ActuatorSelection from './ActuatorSelection.vue'
import MealTable from './MealTable.vue'
import ExerciseTable from './ExerciseTable.vue'
import ChartGlucose from './ChartGlucose.vue'
import ChartInsulinCarbs from './ChartInsulinCarbs.vue'
import ChartSignals from './ChartSignals.vue'
import ChartControllerOutput from './ChartControllerOutput.vue'
import SimulationOptionsConfig from './SimulationOptionsConfig.vue'
import ChartAGP from './ChartAGP.vue'
import { SimulationResult } from '../../types/SimulationResult.js'
import Patient, { PatientProfile } from '../../types/Patient.js'
import Controller from '../../types/Controller.js'
import Sensor from '../../types/Sensor.js'
import Actuator from '../../types/Actuator.js'
import Exercise from '../../types/Exercise.js'
import Meal from '../../types/Meal.js'
//import Simulator, { SimulatorOptions } from '../../core/Simulator.js'
import createUvaPadova from '../../core/models/UvaPadova_T1DMS.js'
import Vettoretti2019 from '../../core/sensors/Vettoretti2019.js'
import StaticInsulinPump from '../../core/actuators/StaticInsulinPump.js'
import Oref0 from '../../core/controllers/Oref0.js'


// prepare simulator
// const sim = new Simulator()

export default defineComponent({

    beforeMount() {
        // set default options for Chart
        defaults.maintainAspectRatio = false
        defaults.responsive = true
        defaults.animation = false
        defaults.normalized = true

        defaults.elements.point.pointStyle = 'line'
        defaults.elements.point.radius = 0

        defaults.plugins.legend.labels.usePointStyle = true

        defaults.interaction.mode = 'nearest'
        defaults.interaction.axis = 'xy'
        defaults.interaction.intersect = false

        defaults.parsing = false
    },

    components: {
        ControllerSelection,
        VirtualPatientSelection,
        SensorSelection,
        ActuatorSelection,
        MealTable,
        ExerciseTable,
        SimulationOptionsConfig,
        ChartGlucose,
        ChartInsulinCarbs,
        ChartControllerOutput,
        ChartAGP,
        ChartSignals,
    },

    //created() {
    //    window.addEventListener('keydown', (e) => {
    //        if (e.ctrlKey && e.key == 'Enter') {
    //            this.run()
    //        }
    //    })
    //},

    data() {
        const pump = new StaticInsulinPump()
        pump.setParameterValues({
        bias_basal:   0,
        relerr_basal: 3.74,
        abserr_basal: 100.13,
        bias_bolus:   0,
        relerr_bolus: 2.48,
        inc_bolus:    0.025,
        max_basal:    35,
        inc_basal:    0.025,
        })

        return {
            patient: new createUvaPadova() as Patient,   // UVA/Padova T1DMS
            patientProfile:{} as PatientProfile,
            controller: new Oref0() as Controller,           // OpenAPS oref0
            sensor: new Vettoretti2019() as Sensor,      // Dexcom G6
            actuator: pump as Actuator,                    // Medtronic M670G
            meals: [] as Meal[],
            exerciseUnits: [] as Exercise[],
            options: {} as any, // SimulatorOptions,
            socket: null as any,
            liveResults: [] as SimulationResult[]
        }
    },

    async mounted() {
        const urlParams = new URLSearchParams(window.location.search)
        const level = parseInt(urlParams.get('level') || '1') as 1 | 2 | 3
        console.log(`[CTF] Challenge Level: ${level}`)

        console.log("Connecting to Backend Bridge...")
        this.socket = io("http://localhost:3000")

        this.socket.on("connect", () => {
            console.log("Connected to GUI!")
        });

        this.socket.off("PUMP_DATA");
        this.socket.on("PUMP_DATA", (data: any) => {
            const currentGlucose = Number(data.glucose);
            const newTimestamp = data.timestamp;

            if (this.liveResults.length > 0 && 
                newTimestamp < this.liveResults[this.liveResults.length - 1].t.valueOf()) {
                    console.log("Clearing chart");
                    this.liveResults = [];
                    (this.$refs.chartGlucose as any).reset();
                }

            console.log(`Frontend caught glucose value: ${currentGlucose} mg/dL`);

            const resultPoint: SimulationResult = {
                t: new Date(data.timestamp), // Time
                y: { 
                    Gp: currentGlucose, 
                    CGM: currentGlucose
                 }, 
                s: { CGM: currentGlucose },   // The Chart component looks for y.CGM
                x: {}, u: {}, c: {}, a: {} 
            };
            this.liveResults.push(resultPoint)

            this.liveResults = [...this.liveResults];
            if (this.$refs.chartGlucose) {
                this.propagateSimulationResults(this.liveResults);
            }
        });
    },

    methods: {
        async run(): Promise<void> {
            await this.$nextTick() 
            this.resetCharts()
            this.resetCharts()
            this.liveResults = []
            this.socket?.emit("RESTART_SIM")
            console.log("Charts cleared, requested simulation restart")

            // sim.setPatient(this.getPatient())
            // sim.setController(this.getController())
            // sim.setMeals(this.getMeals())
            // sim.setExerciseUnits(this.getExerciseUnits())
            // sim.setOptions(this.getOptions())
            // sim.setSensor(this.getSensor())
            // sim.setActuator(this.getActuator())
            // sim.runSimulation()

            // propagate results to charts
            //const results = sim.getSimulationResults()
            //this.propagateSimulationResults(results)
        },
        getController(): Controller {
            return <Controller>toRaw(this.controller)
        },
        getPatient(): Patient {
            return <Patient>toRaw(this.patient)
        },
        getSensor(): Sensor {
            return <Sensor>toRaw(this.sensor)
        },
        getActuator(): Actuator {
            return <Actuator>toRaw(this.actuator)
        },
        getMeals(): Meal[] {
            return toRaw(this.meals)
        },
        getExerciseUnits(): Exercise[] {
            return toRaw(this.exerciseUnits)
        },
        getOptions(): Object {
            const options = <InstanceType<typeof SimulationOptionsConfig>>
                this.$refs.options
            return toRaw(options.getParameterValues())
        },
        controllerChanged(newController: Controller): void {
            if (typeof newController !== "undefined") {
                console.log("Controller changed")
                console.log(newController)
                this.controller = newController
            }
        },
        patientChanged(newPatient: Patient): void {
            if (typeof newPatient !== "undefined") {
                console.log("Patient changed")
                this.patient = newPatient
                const profile = newPatient?.getPatientProfile?.()
                if (typeof profile !== "undefined") {
                    this.patientProfile = profile
                }
            }
        },
        sensorChanged(newSensor: Sensor): void {
            if (typeof newSensor !== "undefined") {
                console.log("Sensor changed")
                console.log(newSensor)
                this.sensor = newSensor
            }
        },
        actuatorChanged(newActuator: Actuator): void {
            if (typeof newActuator !== "undefined") {
                console.log("Actuator changed")
                this.actuator = newActuator
            }
        },
        mealsChanged(newMeals: Meal[]) {
            this.meals = newMeals
        },
        exercisesChanged(newExercises: Exercise[]) {
            this.exerciseUnits = newExercises
        },
        optionsChanged(newOptions: any) {
            if (typeof newOptions !== "undefined") {
                console.log("Options changed")
                this.options = newOptions
            }
        },
        resetCharts() {
            for (const chart in this.$refs) {
                try {
                    (<any>this.$refs[chart]).reset?.()
                } catch (e) {
                console.warn(`Could not reset ${chart}`, e)
                }
            }
        },
        propagateSimulationResults(simResults: SimulationResult[]) {

            const chartGlucose = this.$refs.chartGlucose as any; 

            if (chartGlucose && typeof chartGlucose.setSimulationResults === 'function') {
                chartGlucose.setSimulationResults(simResults);
            }

            const chartInsulinCarbs = this.$refs.chartInsulinCarbs as any;
            if (chartInsulinCarbs && typeof chartInsulinCarbs.setSimulationResults === 'function') {
                chartInsulinCarbs.setSimulationResults(simResults);
            }

            /* for (const chart in this.$refs) {
                (<any>this.$refs[chart]).setSimulationResults?.(simResults) 
            } */
        },
        /** callback when mouse hovers over medication chart */
        controllerDataHover(t0: Date, data: Object): void {
            if (typeof data === "undefined") {
                return
            }
            for (const chartName in this.$refs) {
                const chart = <any>this.$refs[chartName]
                chart.controllerDataHover?.(t0, toRaw(data))
            }
        },
    },
})
</script>


<template>
    <div class="lt1-container">
        <div style="display:none;">
            <ControllerSelection @controllerChanged="controllerChanged" 
                :patientProfile="patientProfile" ref="controller" />
            <SensorSelection @valueChanged="sensorChanged" />
            <ActuatorSelection @valueChanged="actuatorChanged" />
            <VirtualPatientSelection @patientChanged="patientChanged" />
            <MealTable v-if="options.t0" :t0="options.t0" @mealsChanged="mealsChanged" ref="meals" />
            <ExerciseTable v-if="options.t0" :t0="options.t0" @exercisesChanged="exercisesChanged" />
            <SimulationOptionsConfig @valueChanged="optionsChanged" ref="options" />
        </div>

        <div style="text-align:center; margin: 1rem;">
            <input type="button" :value="$t('run')" @click="run" />
        </div>

        <div class="box lt1-results" style="width: 100%;">
            <h2>{{ $t("results") }}</h2>
            <ChartGlucose ref="chartGlucose" :results="liveResults" />
            <ChartInsulinCarbs ref="chartInsulinCarbs" @selectLog="controllerDataHover" />
            <ChartControllerOutput ref="chartControllerOutput" />
        </div>
    </div>
</template>


<style lang="css">

</style>


<i18n locale="en">
{
	"settings": 	"Settings",
	"run": 			"restart simulation",
	"results":		"Results",
    "shortcut":     "or press Ctrl+Enter",
}
</i18n>
<i18n locale="de">
{
	"settings": 	"Einstellungen",
	"run": 			"Simulation neu starten",
	"results":		"Ergebnisse",
    "shortcut":     "oder Strg+Eingabe drücken"
}
</i18n>
