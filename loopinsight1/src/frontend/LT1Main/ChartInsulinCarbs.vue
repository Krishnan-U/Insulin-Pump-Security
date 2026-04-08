<script lang="ts">
/** 
 * This file is part of LoopInsighT1, an open source tool to
 * simulate closed-loop glycemic control in type 1 diabetes.
 * Distributed under the MIT software license.
 * See https://lt1.org for further information.
 */

import { Chart, registerables, TimeScale, ChartDatasetCustomTypesPerDataset } from 'chart.js'
// import Chart from 'chart.js/auto'
import 'chartjs-adapter-luxon'
import { defineComponent, toRaw } from 'vue'
import { ControllerInternals } from '../../types/Controller.js'
import { SimulationResult } from '../../types/SimulationResult.js'
import colors from '../util/Colors.js'
import AccordionBox from './AccordionBox.vue'

Chart.register(...registerables, TimeScale)

export default defineComponent({
    emits: ["selectLog"],
    components: {
        AccordionBox
    },
    data() {
        return {
            controllerOutput: [] as { t: Date, log: ControllerInternals}[],
        }
    },
    setup() {
        // allocate chart as member
        const chart = {} as Chart
        return { chart }
    },
    computed: {
        canvasid(): string {
            return "canvas_insulin_carbs"
        },
    },
    mounted() {
        this.$nextTick(() => { 
            const component = this
            const id = this.canvasid
            const canvas = document.getElementById(id) as HTMLCanvasElement
            if (!canvas) return;

            const ctx = canvas.getContext('2d')!
            try {
                this.chart = new Chart(ctx, {
                    data: {
                        datasets: [
                            <ChartDatasetCustomTypesPerDataset>{
                                type: "line",
                                data: [],
                                yAxisID: 'y',
                                label: this.$t("iir"),
                                borderColor: colors['THURed'],
                                spanGaps: true,
                                stepped: "before",
                            },
                            <ChartDatasetCustomTypesPerDataset>{
                                type: "scatter",
                                data: [],
                                yAxisID: 'y',
                                label: this.$t("ibolus"),
                                backgroundColor: colors['THURed'],
                                borderColor: colors['THUAnthrazit'],
                                radius: 10,
                                pointStyle: "triangle",
                                rotation: 180
                            },
                            <ChartDatasetCustomTypesPerDataset>{
                                type: "scatter",
                                data: [],
                                yAxisID: 'y',
                                label: this.$t("iob"),
                                borderColor: colors['THUGreen'],
                                backgroundColor: colors['THUGreen'],
                                radius: 2,
                                pointStyle: "circle"
                            },
                            <ChartDatasetCustomTypesPerDataset>{
                                type: "scatter",
                                data: [],
                                yAxisID: 'yG',
                                label: this.$t("totalmeal"),
                                borderColor: colors['THUAnthrazit'],
                                backgroundColor: colors['THUDarkBlue'],
                                radius: 10, pointStyle: "triangle",
                                hidden: true,
                            },
                            <ChartDatasetCustomTypesPerDataset>{
                                type: "line",
                                data: [],
                                yAxisID: 'yG',
                                label: this.$t("carbspermin"),
                                borderColor: colors['THUDarkBlue'],
                                stepped: "before",
                                hidden: true,
                            },
                            <ChartDatasetCustomTypesPerDataset>{
                                type: "line",
                                data: [],
                                yAxisID: 'yEx',
                                label: this.$t("exIntensity"),
                                borderColor: colors['THULightGray'],
                                stepped: "before",
                                hidden: true,
                            },
                            <ChartDatasetCustomTypesPerDataset>{
                                type: "line",
                                data: [],
                                yAxisID: 'y',
                                label: this.$t("pumpoutput"),
                                borderColor: colors['THURed'],
                                spanGaps: true,
                                stepped: "before",
                                hidden: true,
                            },
                            
                        ]
                    },
                    options: {
                        layout: {
                            padding: { right: 20 },
                        },
                        scales: {
                            x: {
                                type: "linear",   
                                offset: false,
                                ticks: {
                                    callback: function(value){
                                        const date = new Date(value);
                                        const hours = date.getHours().toString().padStart(2, '0');
                                        const minutes = date.getMinutes().toString().padStart(2, '0');

                                        return hours + ':' + minutes;
                                    }
                                },
                            },
                            y: {
                                title: { display: true, text: "U, U/h" },
                                min: 0,
                                ticks: { stepSize: 1 },
                                suggestedMax: 2,
                            },
                            yG: {
                                title: { display: true, text: "g, g/min" },
                                position: 'right',
                                min: 0,
                                suggestedMax: 30,
                                ticks: { stepSize: 10 },
                                grid: { drawOnChartArea: false },
                            },
                            yEx: {
                                title: { display: true, text: "%" },
                                position: 'right',
                                min: 0,
                                suggestedMax: 100,
                                ticks: { stepSize: 10 },
                                grid: { drawOnChartArea: false },
                            },
                        },
                        plugins: {
                            legend: {
                                labels: {
                                    filter: (legendItem) => (legendItem.datasetIndex ?? -1) <= 2
                                }
                            },
                            tooltip: {
                                callbacks: {
                                    afterBody: (context) => {
                                        const ctx = context.filter(
                                            (context_) => context_.datasetIndex <= 2)
                                        if (ctx.length === 0) return
                                        const t0: number = ctx[0].parsed.x ?? 0
                                        const output = component.controllerOutput.filter(
                                            (entry: any) => entry.t.valueOf() === t0)
                                        if (output.length) {
                                            component.$emit("selectLog", new Date(t0), toRaw(output[0].log))
                                        }
                                    },
                                },
                            },
                        },
                    },
                });
                this.reset();
            } catch (e) {
                console.error("Failed to build Insulin/Carb chart:", e);
            }
        });
    },
    methods: {
        reset() {
            if (!this.chart || !this.chart.data || !this.chart.data.datasets) return;

            let datasets = this.chart.data.datasets
            for (let i = 0; i < datasets.length; i++) {
                datasets[i].data = []
            }
            this.controllerOutput = []
        },
        setSimulationResults(results: SimulationResult[]) {
            if (!this.chart || !this.chart.data || !this.chart.data.datasets) return;

            for (const result of results) {
                this._pushRecord(result)
            }
            this.update()
        },
        _pushRecord(result: SimulationResult) {
            if (!this.chart || !this.chart.data || !this.chart.data.datasets) return;

            const t = result.t
            const c = result.c
            const u = result.u
            const log = result.log
            const datasets = this.chart.data.datasets
            if (typeof c.iir !== "undefined") {
                datasets[0].data.push({ x: t.valueOf(), y: c.iir })
            }
            if (typeof c.ibolus !== "undefined" && c.ibolus > 0) {
                datasets[1].data.push({ x: t.valueOf(), y: c.ibolus })
            }
            if (typeof log?.IOB !== "undefined") {
                datasets[2].data.push({ x: t.valueOf(), y: log.IOB })
            }
            if (typeof log !== "undefined" &&
                ((log?.debug?.length || 0) > 0 || (log?.reason?.length || 0) > 0)) {
                this.controllerOutput.push({ t, log })
            }
            datasets[3].data.push({ x: t.valueOf(), y: u.meal || NaN })
            datasets[4].data.push({ x: t.valueOf(), y: (u.carbs || 0) > 0 ? (u.carbs as number) : NaN })
            datasets[5].data.push({ x: t.valueOf(), y: (u.exercise || 0) > 0 ? (u.exercise as number) : NaN })
            datasets[6].data.push({ x: t.valueOf(), y: ((u.iir ?? 0) > 10 ? NaN : (u.iir ?? 0)) as number })
        },
        update() {
            if (!this.chart) return;
            this.chart.update()
        },
    },
})
</script>


<template>
    <AccordionBox :title="$t('title')" :initial="true">
        <div class="canvas-chart">
            <canvas :id="canvasid"></canvas>
        </div>
    </AccordionBox>
</template>


<i18n locale="en">
{
	"title":		"Insulin dosage only",
	"iir":			"insulin infusion rate in U/h",
	"ibolus":		"insulin bolus in U",
    "pumpoutput":   "insulin pump output in U/h",
	"iob":			"calculated IOB in U",
	"totalmeal":	"total meal in g",
	"carbspermin":	"intake in g/min",
	"exIntensity":	"exercise intensity in %",
}
</i18n>
<i18n locale="de">
{
	"title": 		"Nur Insulindosierung",
	"iir":			"Insulinrate in U/h",
	"ibolus":		"Insulinbolus in U",
    "pumpoutput":   "Insulinabgabe der Pumpe in U/h",
	"iob":			"Berechnetes IOB in U",
	"totalmeal":	"Gesamte Mahlzeit in g",
	"carbspermin":	"Aufnahme in g/min",
	"exIntensity":	"Sportintensität in %",
}
</i18n>
