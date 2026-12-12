package com.plantpulse.monitor;

import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import java.time.Instant;

@Entity
public class Reading {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    private double temperature;
    private double pressure;
    private double flowRate;
    private String status;
    private Instant recordedAt;

    protected Reading() { }

    public Reading(double temperature, double pressure, double flowRate, String status, Instant recordedAt) {
        this.temperature = temperature;
        this.pressure = pressure;
        this.flowRate = flowRate;
        this.status = status;
        this.recordedAt = recordedAt;
    }

    public Long getId() { return id; }
    public double getTemperature() { return temperature; }
    public double getPressure() { return pressure; }
    public double getFlowRate() { return flowRate; }
    public String getStatus() { return status; }
    public Instant getRecordedAt() { return recordedAt; }
}
