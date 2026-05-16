export class HydraulicSystemMLModel {
    private thresholds = {
        temperature: { normal: [30, 65], warning: [65, 75], anomaly: [75, 120] },
        pressure: { normal: [100, 200], warning: [200, 280], anomaly: [280, 400] },
        vibration: { normal: [0, 4], warning: [4, 6], anomaly: [6, 15] }
    };

    private analyzeParameter(value: number, type: 'temperature' | 'pressure' | 'vibration') {
        const ranges = this.thresholds[type];
        
        if (value >= ranges.anomaly[0]) return { status: 'anomaly', score: 1.0 };
        if (value >= ranges.warning[0]) return { status: 'warning', score: 0.7 };
        if (value >= ranges.normal[0] && value <= ranges.normal[1]) return { status: 'normal', score: 0.0 };
        if (value < ranges.normal[0]) return { status: 'warning', score: 0.5 };
        return { status: 'normal', score: 0.0 };
    }

    public predict(temperature: number, pressure: number, vibration: number) {
        const tempAnalysis = this.analyzeParameter(temperature, 'temperature');
        const pressureAnalysis = this.analyzeParameter(pressure, 'pressure');
        const vibrationAnalysis = this.analyzeParameter(vibration, 'vibration');

        const maxScore = Math.max(
            tempAnalysis.score,
            pressureAnalysis.score, 
            vibrationAnalysis.score
        );

        let status, description, probability;
        
        if (maxScore >= 1.0) {
            status = 'anomaly'; description = '🔴 АВАРИЙНАЯ СИТУАЦИЯ'; probability = 0.95;
        } else if (maxScore >= 0.7) {
            status = 'warning'; description = '🟡 ТРЕБУЕТ ВНИМАНИЯ'; probability = 0.75;
        } else if (maxScore >= 0.5) {
            status = 'warning'; description = '🟡 НЕБОЛЬШИЕ ОТКЛОНЕНИЯ'; probability = 0.6;
        } else {
            status = 'normal'; description = '🟢 НОРМАЛЬНОЕ СОСТОЯНИЕ'; probability = 0.1;
        }

        return {
            status, probability, description,
            parameterAnalysis: {
                temperature: tempAnalysis,
                pressure: pressureAnalysis,
                vibration: vibrationAnalysis
            }
        };
    }
}
