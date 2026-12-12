# PlantPulse AI Monitor

PlantPulse AI Monitor is a demonstration dashboard for monitoring an industrial plant. It displays temperature, pipeline pressure, flow rate, machine status, alerts, and recent readings.

> **Important:** This learning/demo project generates simulated sensor readings and uses simple threshold rules. It is not connected to real industrial sensors, does not contain a trained AI model, and must not be used to control or protect real machinery.

## Technology stack

- Java 17 and Spring Boot 3
- Spring Web and Spring Data JPA
- H2 in-memory database
- HTML, CSS, and JavaScript
- Maven and Docker
- Render Blueprint deployment configuration

## Run locally

You need Java 17+ and Maven installed.

```bash
mvn spring-boot:run
```

Open `http://localhost:8080`.

Or build and run the Docker image:

```bash
docker build -t plantpulse-ai .
docker run -p 8080:8080 plantpulse-ai
```

## API endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/dashboard` | Current readings, machine status, and latest alerts |
| GET | `/api/history` | Recent saved readings |
| POST | `/api/simulation` | Enable or pause simulated readings |
| POST | `/api/readings` | Submit a demonstration reading |

Pause the simulator:

```json
{"enabled": false}
```

Resume it:

```json
{"enabled": true}
```

Submit a sample reading:

```json
{"temperature": 91, "pressure": 7.4, "flowRate": 155}
```

## Demo alert thresholds

- Temperature: warning at 85 °C; critical at 100 °C.
- Pressure: warning at 7 bar; critical at 8.5 bar.
- Flow rate: warning at 150 L/min; critical at 165 L/min.

These are illustrative software thresholds only. They are not engineering or safety limits.

## Deploy to Render

1. Push the **contents** of this folder to the root of a GitHub repository. Ensure `render.yaml`, `Dockerfile`, `pom.xml`, `.gitignore`, and `src/` are at the repository root.
2. In Render, choose **New + → Blueprint**.
3. Select the GitHub repository containing this project.
4. Render reads `render.yaml` and proposes the `plantpulse-ai-monitor` web service.
5. Review the service and choose **Apply**. Check the service's **Events** and **Logs** if deployment fails.

The Docker build compiles the app using Maven and Java 17. Render supplies the `PORT` environment variable; the Docker entrypoint uses it automatically.

## Data storage note

The H2 database is in-memory. Reading history is reset whenever the application restarts or redeploys. Use a managed persistent database for long-term storage.


## Simulated process flow and valve controls

The dashboard includes a process-flow demonstration with five selectable valves (Valve 1–Valve 5). Select a valve symbol to view its state, opening percentage, illustrative line pressure, and estimated flow. The Open and Close buttons update the simulated valve state through the Spring Boot API.

Valve endpoints:
- `GET /api/valves`
- `POST /api/valves/{id}/open`
- `POST /api/valves/{id}/close`

These controls are software simulation only. They do not connect to PLCs, physical valves, or industrial equipment and must not be used for operational control or safety decisions.
