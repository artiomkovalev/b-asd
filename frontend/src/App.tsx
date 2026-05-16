import React, { useState } from "react";
import axios from "axios";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
);

type MLAnalysis = {
  status: "normal" | "warning" | "anomaly";
  probability: number;
  description: string;
  parameterAnalysis: {
    temperature: { status: string; score: number };
    pressure: { status: string; score: number };
    vibration: { status: string; score: number };
  };
};

type SensorData = {
  id: number;
  time: string;
  temperature: number;
  pressure: number;
  vibration: number;
  scenario: string;
  mlAnalysis?: MLAnalysis | null;
};

// Компонент графика
const SensorChart = ({
  title,
  data,
  labels,
  pointColors,
  label,
  borderColor,
}: any) => {
  const chartData = {
    labels,
    datasets: [
      {
        label,
        data,
        borderColor,
        backgroundColor: borderColor + "15",
        pointBackgroundColor: pointColors,
        pointBorderColor: "#fff",
        borderWidth: 2.5,
        pointRadius: 5,
        pointHoverRadius: 8,
        tension: 0.4,
        fill: true,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(17, 24, 39, 0.9)",
        padding: 10,
        cornerRadius: 8,
      },
    },
    scales: {
      y: { beginAtZero: false, grid: { color: "#f3f4f6" } },
      x: { grid: { display: false } },
    },
    animation: { duration: 400 },
  };

  return (
    <div className="chart-card">
      <h4>{title}</h4>
      <div className="chart-wrapper">
        <Line data={chartData} options={options} />
      </div>
    </div>
  );
};

export default function App() {
  const [sensorData, setSensorData] = useState<SensorData[]>([]);
  const [resultMessage, setResultMessage] = useState<{
    html: React.ReactNode;
    type: string;
  } | null>(null);

  const handleGenerate = async () => {
    try {
      const res = await axios.get("/api/generate");
      const newData: SensorData = res.data;
      setSensorData((prev) => {
        const updated = [...prev, newData];
        return updated.length > 12 ? updated.slice(-12) : updated;
      });
      setResultMessage(null);
    } catch (e) {
      console.error(e);
      alert("Ошибка при генерации данных. Проверьте запущен ли бекенд (Bun).");
    }
  };

  const handleAnalyze = async () => {
    if (sensorData.length === 0) {
      setResultMessage({
        type: "anomaly",
        html: <p>❌ Нет данных для анализа. Сначала сгенерируйте данные.</p>,
      });
      return;
    }

    try {
      const res = await axios.post("/api/analyze", { data: sensorData });
      const analyzedData: SensorData[] = res.data;
      setSensorData(analyzedData);

      let anomalyCount = 0;
      let warningCount = 0;
      let normalCount = 0;
      let problemDetails: string[] = [];

      analyzedData.forEach((d) => {
        if (d.mlAnalysis?.status === "anomaly") {
          anomalyCount++;
          const params = d.mlAnalysis.parameterAnalysis;
          if (params.temperature.status === "anomaly")
            problemDetails.push(`Температура (${d.temperature}°C)`);
          if (params.pressure.status === "anomaly")
            problemDetails.push(`Давление (${d.pressure} бар)`);
          if (params.vibration.status === "anomaly")
            problemDetails.push(`Вибрация (${d.vibration} мм/с)`);
        } else if (d.mlAnalysis?.status === "warning") warningCount++;
        else normalCount++;
      });

      if (anomalyCount > 0) {
        const uniqueProblems = [...new Set(problemDetails)];
        setResultMessage({
          type: "anomaly",
          html: (
            <>
              <h4>🔴 Обнаружена Аварийная Ситуация</h4>
              <p>
                В <strong>{anomalyCount}</strong> измерениях обнаружены
                критические отклонения!
              </p>
              <p style={{ marginTop: "0.5rem", fontSize: "0.9rem" }}>
                Причины: {uniqueProblems.join(", ")}
              </p>
              <strong style={{ display: "block", marginTop: "1rem" }}>
                Рекомендуется немедленная остановка агрегатов.
              </strong>
            </>
          ),
        });
      } else if (warningCount > 0) {
        setResultMessage({
          type: "warning",
          html: (
            <>
              <h4>🟡 Система Требует Внимания</h4>
              <p>
                Зафиксировано <strong>{warningCount}</strong> предупреждений.
                Возможен износ оборудования.
              </p>
            </>
          ),
        });
      } else {
        setResultMessage({
          type: "normal",
          html: (
            <>
              <h4>🟢 Все системы в норме</h4>
              <p>
                Аномалий не выявлено. Оборудование работает в штатном режиме.
              </p>
            </>
          ),
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleClear = () => {
    setSensorData([]);
    setResultMessage(null);
  };

  const chartLabels = sensorData.map((d) => d.time);
  const getPointColor = (d: SensorData) => {
    if (!d.mlAnalysis) return "#9ca3af";
    if (d.mlAnalysis.status === "anomaly") return "#ef4444";
    if (d.mlAnalysis.status === "warning") return "#f59e0b";
    return "#10b981";
  };
  const pointColors = sensorData.map(getPointColor);

  return (
    <>
      <header className="header">
        <div className="header-container">
          <div className="logo">Hydra-ML Monitor</div>
        </div>
      </header>

      <main className="container">
        <div className="card">
          <h2 style={{ marginBottom: "1.5rem", color: "#111827" }}>
            Панель управления гидравликой
          </h2>

          <div className="controls-group">
            <button onClick={handleGenerate} className="btn btn-primary">
              ⚡ Сгенерировать данные
            </button>
            <button
              onClick={handleAnalyze}
              className="btn btn-secondary"
              disabled={sensorData.length === 0}
            >
              🧠 Запустить ML-анализ
            </button>
            <button onClick={handleClear} className="btn btn-danger">
              🗑 Очистить
            </button>
          </div>

          {resultMessage && (
            <div className={`result-panel ${resultMessage.type}`}>
              {resultMessage.html}
            </div>
          )}
        </div>

        {/* Таблицы и Графики */}
        {sensorData.length > 0 ? (
          <>
            <div className="card">
              <h3 style={{ marginBottom: "1rem" }}>История показаний</h3>
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Время</th>
                      <th>Режим</th>
                      <th>Температура</th>
                      <th>Давление</th>
                      <th>Вибрация</th>
                      <th>Статус (ML)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sensorData.map((data) => (
                      <tr key={data.id}>
                        <td style={{ fontWeight: 500 }}>{data.time}</td>
                        <td style={{ color: "#6b7280", fontSize: "0.9rem" }}>
                          {data.scenario}
                        </td>
                        <td>{data.temperature} °C</td>
                        <td>{data.pressure} бар</td>
                        <td>{data.vibration} мм/с</td>
                        <td>
                          {data.mlAnalysis ? (
                            <span
                              className={`badge badge-${data.mlAnalysis.status}`}
                            >
                              {data.mlAnalysis.status === "normal"
                                ? "В норме"
                                : data.mlAnalysis.status === "warning"
                                  ? "Внимание"
                                  : "Авария"}
                            </span>
                          ) : (
                            <span className="badge badge-waiting">
                              Ожидает...
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="charts-grid" style={{ marginBottom: "3rem" }}>
              <SensorChart
                title="📈 Температура жидкости (°C)"
                data={sensorData.map((d) => d.temperature)}
                labels={chartLabels}
                pointColors={pointColors}
                borderColor="#ef4444"
              />
              <SensorChart
                title="🌊 Давление в контуре (бар)"
                data={sensorData.map((d) => d.pressure)}
                labels={chartLabels}
                pointColors={pointColors}
                borderColor="#3b82f6"
              />
              <SensorChart
                title="⚡ Уровень вибрации (мм/с)"
                data={sensorData.map((d) => d.vibration)}
                labels={chartLabels}
                pointColors={pointColors}
                borderColor="#8b5cf6"
              />
            </div>
          </>
        ) : (
          <div
            className="card"
            style={{
              textAlign: "center",
              padding: "4rem 2rem",
              color: "#6b7280",
              marginBottom: "3rem",
            }}
          >
            <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>📊</div>
            <h3>Нет данных для отображения</h3>
            <p style={{ marginTop: "0.5rem" }}>
              Нажмите "Сгенерировать данные", чтобы запустить симуляцию
              датчиков.
            </p>
          </div>
        )}

        {/* НОВЫЙ БЛОК: Научная информация и источники */}
        <div className="card">
          <h2 style={{ marginBottom: "1.5rem", color: "#111827" }}>
            Методология и научная база
          </h2>

          <div className="science-grid">
            <div className="science-block">
              <h3>Физические основы диагностики</h3>
              <p>
                <strong>Закон Паскаля (Давление):</strong>{" "}
                <code>P = F / A</code>
                <br />
                Для промышленных гидравлических систем критическое давление
                рассчитывается с учетом предела текучести материалов:{" "}
                <code>
                  P<sub>крит</sub> = (2 × σ<sub>т</sub> × t) / D
                </code>
                . Превышение порога в 280 бар указывает на потенциальный отказ
                предохранительных клапанов.
              </p>
              <p>
                <strong>Спектральный анализ (Вибрация):</strong>
                <br />
                Количественная оценка вибрационного состояния проводится по
                стандарту <strong>ISO 10816</strong> с вычислением
                среднеквадратичного значения ускорения (a<sub>RMS</sub>).
                Значения <code> 6 мм/с</code> требуют немедленного
                вмешательства.
              </p>
              <p>
                <strong>Машинное обучение (Логистическая регрессия):</strong>
                <br />
                Система использует функцию принятия решения:{" "}
                <code>
                  p = 1 / (1 + e<sup>-z</sup>)
                </code>
                , где <code>z = w₁T + w₂P + w₃V + b</code>. Алгоритм непрерывно
                анализирует многомерные временные ряды, предсказывая вероятность
                аномалий.
              </p>
            </div>

            <div className="science-block">
              <h3>Научные статьи и внешние источники</h3>
              <ul className="source-list">
                <li>
                  <a
                    href="https://ieeexplore.ieee.org/document/8584988"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <strong>Predictive Maintenance in Hydraulic Systems</strong>
                    <span>
                      IEEE Xplore | Исследование применения алгоритмов машинного
                      обучения для раннего предсказания отказов гидравлических
                      насосов.
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.sciencedirect.com/science/article/pii/S095965262032599X"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <strong>Machine Learning-based Condition Monitoring</strong>
                    <span>
                      ScienceDirect | Комплексный анализ вибрационных и
                      температурных сигналов для диагностики гидроцилиндров и
                      поршней.
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href="https://www.iso.org/standard/5034.html"
                    target="_blank"
                    rel="noreferrer"
                  >
                    <strong>ISO 10816-1:1995 (Mechanical vibration)</strong>
                    <span>
                      ISO Standards | Международный стандарт оценки вибрации
                      машин посредством измерений на невращающихся частях.
                    </span>
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </main>
    </>
  );
}
