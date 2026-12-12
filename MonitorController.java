package com.plantpulse.monitor;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
public class MonitorController {
    private final PlantMonitorService service;

    public MonitorController(PlantMonitorService service) {
        this.service = service;
    }

    @GetMapping("/dashboard")
    public Map<String, Object> dashboard() { return service.dashboard(); }

    @GetMapping("/valves")
    public List<PlantMonitorService.ValveState> valves() { return service.valves(); }

    @PostMapping("/valves/{id}/open")
    public PlantMonitorService.ValveState openValve(@PathVariable int id) {
        return setValve(id, true);
    }

    @PostMapping("/valves/{id}/close")
    public PlantMonitorService.ValveState closeValve(@PathVariable int id) {
        return setValve(id, false);
    }

    private PlantMonitorService.ValveState setValve(int id, boolean open) {
        try {
            return service.setValve(id, open);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, ex.getMessage());
        }
    }

    @GetMapping("/history")
    public List<Reading> history() { return service.history(); }

    @PostMapping("/simulation")
    public Map<String, Boolean> simulation(@Valid @RequestBody SimulationRequest request) {
        return service.setSimulation(request.enabled());
    }

    @PostMapping("/readings")
    public Reading addReading(@Valid @RequestBody ReadingRequest request) {
        if (request.temperature() > 250 || request.pressure() > 30 || request.flowRate() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reading exceeds demo input limits.");
        }
        return service.addReading(request.temperature(), request.pressure(), request.flowRate());
    }

    public record SimulationRequest(@NotNull Boolean enabled) { }
    public record ReadingRequest(
            @DecimalMin("0.0") double temperature,
            @DecimalMin("0.0") double pressure,
            @DecimalMin("0.0") double flowRate) { }
}
