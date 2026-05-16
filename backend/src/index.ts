import express from 'express';
import cors from 'cors';
import { HydraulicSystemMLModel } from './ml';

const app = express();
app.use(cors());
app.use(express.json());

const mlModel = new HydraulicSystemMLModel();

app.get('/api/generate', (req, res) => {
    const now = new Date();
    const time = now.toLocaleTimeString('ru-RU');
    const scenario = Math.random();
    
    let temperature: number, pressure: number, vibration: number, scenarioDesc: string;
    
    if (scenario < 0.6) {
        temperature = Math.floor(Math.random() * 25) + 40;
      pressure = Math.floor(Math.random() * 80) + 120;
        vibration = Number((Math.random() * 3).toFixed(1));
        scenarioDesc = 'Нормальный режим';
    } else if (scenario < 0.85) {
        temperature = Math.floor(Math.random() * 10) + 65;
        pressure = Math.floor(Math.random() * 60) + 200;
        vibration = Number((Math.random() * 2 + 3).toFixed(1));
        scenarioDesc = 'Повышенная нагрузка';
    } else {
        temperature = Math.floor(Math.random() * 30) + 75;
        pressure = Math.floor(Math.random() * 100) + 280;
        vibration = Number((Math.random() * 5 + 6).toFixed(1));
        scenarioDesc = 'Критический режим';
    }

    res.json({
        id: now.getTime(),
        time,
        temperature,
        pressure,
        vibration,
        scenario: scenarioDesc,
        mlAnalysis: null
    });
});

app.post('/api/analyze', (req, res) => {
    const { data } = req.body;
    if (!Array.isArray(data)) {
        return res.status(400).json({ error: 'Data should be an array' });
    }

    const analyzedData = data.map((item: any) => ({
        ...item,
        mlAnalysis: mlModel.predict(item.temperature, item.pressure, item.vibration)
    }));

    res.json(analyzedData);
});

const PORT = 4556;
app.listen(PORT, () => {
    console.log(`Backend server is running on port ${PORT}`);
});
