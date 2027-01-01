**English** | [Polski](peanut.pl.md)

# PeaNUT

SPDpage extends the existing PeaNUT integration. The compact tile defaults to input and output voltage (V), UPS load (%) and output power (real power, W), when the UPS reports them. Previously configured field selections, including battery charge and status, remain valid. Apparent power in VA is not a substitute for real power.

Enable **Extended view** to display the reported parameters. Each supported measurement has its own switch: remaining battery runtime, battery voltage and capacity, battery current and temperature, charge and thresholds, input/output voltages, frequencies, currents and powers, rated W and VA, UPS efficiency, temperature, alarms and self-test, manufacturer, model, serial, firmware and driver. The serial number is off by default. Values already shown in the compact tile are not repeated. Missing or invalid values are omitted; a real zero is shown.

Four independently selectable live charts (UPS load, input voltage, output voltage and output power) show actual successful readings while this view is open. They follow global chart mode and refresh from Hosts and disks. Live mode retains up to 60 real samples; 24-hour mode keeps actual samples collected in the open view at no more than one per minute. They start empty and do not invent older data. The public PeaNUT measurement endpoint provides current values, not historical samples; its own InfluxDB charts require separately configured InfluxDB read access. SPDpage does not request that access and does not persist live samples across view reloads.

## Configuration

```yaml
widget:
  type: peanut
  url: http://peanut.example:8080
  key: ups
  username: reader # if configured
  password: YOUR_PASSWORD
  extended: true
  peanutDetails: battery.runtime,battery.voltage,ups.power,device.mfr,device.model
  peanutCharts: ups.load,input.voltage,output.voltage
```

Omit `peanutDetails` for the default useful details: battery charge, estimated runtime, UPS status, and input/output frequency. All other fields are available as independent switches, including the serial number. Use `none` to deselect all. The default `peanutCharts` value selects no charts. Options use comma-separated NUT variable names and can be saved using the editor switches.

The configured UPS endpoint is queried read-only with the existing PeaNUT widget credentials. There are no switches to operate the physical UPS. Available fields depend on the hardware and NUT driver. See [PeaNUT's API documentation](https://github.com/Brandawg93/PeaNUT) and the [NUT variable definitions](https://networkupstools.org/docs/user-manual.chunked/_variables.html). The extended options are specific to SPDpage.
