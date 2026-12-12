package com.plantpulse.monitor;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicBoolean;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class PlantMonitorService {
    private final ReadingRepository repository;
    private final AtomicBoolean simulationEnabled = new AtomicBoolean(true);

    public PlantMonitorService(ReadingRepository repository) {
        this.repository = repository;
        repository.save(createReading(72.0, 5.2, 120.0));
    }

    @Scheduled(fixedRate = 5000)
    public void generateReading() {
        if (!simulationEnabled.get()) return;
        double temperature = 68 + ThreadLocalRandom.current().nextDouble(0, 32);
        double pressure = 4.5 + ThreadLocalRandom.current().nextDouble(0, 4.5);
        double flowRate = 110 + ThreadLocalRandom.current().nextDouble(0, 65);
        repository.save(createReading(temperature, pressure, flowRate));
    }

    public Map<String, Object> dashboard() {
        List<Reading> readings = repository.findTop30ByOrderByRecordedAtDesc();
        Reading latest = readings.isEmpty() ? createReading(0, 0, 0) : readings.get(0);
        return Map.of(
                "latest", latest,
                "status", latest.getStatus(),
                "alerts", alertsFor(latest),
                "simulationEnabled", simulationEnabled.get(),
                "totalReadings", repository.count());
    }

    public List<Reading> history() {
        return repository.findTop30ByOrderByRecordedAtDesc();
    }

    public Map<String, Boolean> setSimulation(boolean enabled) {
        simulationEnabled.set(enabled);
        return Map.of("enabled", enabled);
    }

    public Reading addReading(double temperature, double pressure, double flowRate) {
        return repository.save(createReading(temperature, pressure, flowRate));
    }

    private Reading createReading(double temperature, double pressure, double flowRate) {
        String status = determineStatus(temperature, pressure, flowRate);
        return new Reading(temperature, pressure, flowRate, status, Instant.now());
    }

    private String determineStatus(double temperature, double pressure, double flowRate) {
        if (temperature >= 100 || pressure >= 8.5 || flowRate >= 165) return "CRITICAL";
        if (temperature >= 85 || pressure >= 7 || flowRate >= 150) return "WARNING";
        return "RUNNING";
    }

    private List<String> alertsFor(Reading reading) {
        java.util.ArrayList<String> alerts = new java.util.ArrayList<>();
        if (reading.getTemperature() >= 85) alerts.add("Temperature is above the normal demo range.");
        if (reading.getPressure() >= 7) alerts.add("Pipeline pressure is above the normal demo range.");
        if (reading.getFlowRate() >= 150) alerts.add("Flow rate is above the normal demo range.");
        if (alerts.isEmpty()) alerts.add("All monitored values are within demo thresholds.");
        return alerts;
    }
}
