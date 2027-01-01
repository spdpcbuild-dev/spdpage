// Names and units are those of NUT's read-only variable list (not UPS commands).
// https://networkupstools.org/docs/user-manual.chunked/_variables.html
const languages = ["en", "pl", "de", "es", "fr", "it"];
export function peanutLabel(labels, locale = "en") {
  return labels[languages.indexOf(locale.toLowerCase().split(/[-_]/)[0])] ?? labels[0];
}

export const peanutCopy = {
  title: ["UPS details", "Szczegóły UPS", "USV-Details", "Detalles del SAI", "Détails de l’onduleur", "Dettagli UPS"],
  options: [
    "Additional UPS values",
    "Dodatkowe dane UPS",
    "Zusätzliche USV-Werte",
    "Valores adicionales del SAI",
    "Valeurs supplémentaires de l’onduleur",
    "Valori UPS aggiuntivi",
  ],
  hint: [
    "Only values reported by your UPS are displayed; values already selected for the compact tile are not repeated.",
    "Wyświetlane są tylko dane udostępniane przez UPS; wartości wybrane już dla widoku podstawowego nie są powtarzane.",
    "Nur von der USV gemeldete Werte werden angezeigt; Werte der kompakten Kachel werden nicht wiederholt.",
    "Solo se muestran los valores informados por el SAI; los valores de la vista compacta no se repiten.",
    "Seules les valeurs fournies par l’onduleur sont affichées ; les valeurs de la vue compacte ne sont pas répétées.",
    "Sono mostrati solo i valori forniti dall’UPS; i valori della vista compatta non vengono ripetuti.",
  ],
};
const groups = {
  battery: ["Battery", "Akumulator", "Batterie", "Batería", "Batterie", "Batteria"],
  power: ["UPS and power", "UPS i moc", "USV und Leistung", "SAI y potencia", "Onduleur et puissance", "UPS e potenza"],
  input: ["Input", "Wejście", "Eingang", "Entrada", "Entrée", "Ingresso"],
  output: ["Output", "Wyjście", "Ausgang", "Salida", "Sortie", "Uscita"],
  device: ["Device", "Urządzenie", "Gerät", "Dispositivo", "Appareil", "Dispositivo"],
  environment: ["Environment", "Otoczenie", "Umgebung", "Entorno", "Environnement", "Ambiente"],
};
const definitions = {
  battery: [
    [
      "battery.charge",
      "%",
      [
        "Battery charge",
        "Naładowanie baterii",
        "Batterieladung",
        "Carga de batería",
        "Charge de la batterie",
        "Carica batteria",
      ],
    ],
    [
      "battery.runtime",
      "duration",
      [
        "Estimated runtime",
        "Szacowany czas pracy",
        "Geschätzte Laufzeit",
        "Autonomía estimada",
        "Autonomie estimée",
        "Autonomia stimata",
      ],
    ],
    [
      "battery.charge.low",
      "%",
      [
        "Low battery threshold",
        "Próg niskiego naładowania",
        "Schwelle für niedrige Ladung",
        "Umbral de batería baja",
        "Seuil de charge faible",
        "Soglia di carica bassa",
      ],
    ],
    [
      "battery.charge.warning",
      "%",
      [
        "Battery warning threshold",
        "Próg ostrzeżenia baterii",
        "Batterie-Warnschwelle",
        "Umbral de advertencia",
        "Seuil d’alerte batterie",
        "Soglia avviso batteria",
      ],
    ],
    [
      "battery.charge.restart",
      "%",
      [
        "Restart charge threshold",
        "Próg naładowania do restartu",
        "Ladeschwelle für Neustart",
        "Umbral de carga de reinicio",
        "Seuil de charge au redémarrage",
        "Soglia di carica per riavvio",
      ],
    ],
    [
      "battery.runtime.low",
      "duration",
      [
        "Low runtime threshold",
        "Próg krótkiego czasu pracy",
        "Schwelle für kurze Laufzeit",
        "Umbral de autonomía baja",
        "Seuil d’autonomie faible",
        "Soglia di autonomia bassa",
      ],
    ],
    [
      "battery.runtime.restart",
      "duration",
      [
        "Restart runtime threshold",
        "Czas pracy do restartu",
        "Laufzeitschwelle für Neustart",
        "Umbral de autonomía de reinicio",
        "Seuil d’autonomie au redémarrage",
        "Soglia autonomia per riavvio",
      ],
    ],
    [
      "battery.voltage",
      "V",
      [
        "Battery voltage",
        "Napięcie baterii",
        "Batteriespannung",
        "Tensión de batería",
        "Tension batterie",
        "Tensione batteria",
      ],
    ],
    [
      "battery.voltage.nominal",
      "V",
      [
        "Nominal battery voltage",
        "Nominalne napięcie baterii",
        "Batterienennspannung",
        "Tensión nominal de batería",
        "Tension nominale batterie",
        "Tensione nominale batteria",
      ],
    ],
    [
      "battery.voltage.low",
      "V",
      [
        "Minimum battery voltage",
        "Minimalne napięcie baterii",
        "Minimale Batteriespannung",
        "Tensión mínima de batería",
        "Tension minimale batterie",
        "Tensione minima batteria",
      ],
    ],
    [
      "battery.voltage.high",
      "V",
      [
        "Maximum battery voltage",
        "Maksymalne napięcie baterii",
        "Maximale Batteriespannung",
        "Tensión máxima de batería",
        "Tension maximale batterie",
        "Tensione massima batteria",
      ],
    ],
    [
      "battery.current",
      "A",
      [
        "Battery current",
        "Prąd baterii",
        "Batteriestrom",
        "Corriente de batería",
        "Courant batterie",
        "Corrente batteria",
      ],
    ],
    [
      "battery.current.total",
      "A",
      [
        "Total battery current",
        "Łączny prąd baterii",
        "Gesamtbatteriestrom",
        "Corriente total de batería",
        "Courant total batterie",
        "Corrente totale batteria",
      ],
    ],
    [
      "battery.capacity",
      "Ah",
      [
        "Battery capacity",
        "Pojemność baterii",
        "Batteriekapazität",
        "Capacidad de batería",
        "Capacité batterie",
        "Capacità batteria",
      ],
    ],
    [
      "battery.temperature",
      "°C",
      [
        "Battery temperature",
        "Temperatura baterii",
        "Batterietemperatur",
        "Temperatura de batería",
        "Température batterie",
        "Temperatura batteria",
      ],
    ],
    [
      "battery.charger.status",
      "text",
      [
        "Charger status",
        "Stan ładowarki",
        "Ladegerätstatus",
        "Estado del cargador",
        "État du chargeur",
        "Stato caricatore",
      ],
    ],
    [
      "battery.type",
      "text",
      ["Battery type", "Typ baterii", "Batterietyp", "Tipo de batería", "Type de batterie", "Tipo batteria"],
    ],
    [
      "battery.date",
      "text",
      ["Battery date", "Data baterii", "Batteriedatum", "Fecha de batería", "Date de batterie", "Data batteria"],
    ],
    [
      "battery.mfr.date",
      "text",
      [
        "Battery manufacture date",
        "Data produkcji baterii",
        "Batterieherstellungsdatum",
        "Fecha de fabricación de batería",
        "Date de fabrication batterie",
        "Data produzione batteria",
      ],
    ],
    [
      "battery.packs",
      "number",
      [
        "Battery packs",
        "Pakiety baterii",
        "Batteriepacks",
        "Paquetes de baterías",
        "Blocs batterie",
        "Pacchi batteria",
      ],
    ],
  ],
  power: [
    ["ups.status", "status", ["UPS status", "Stan UPS", "USV-Status", "Estado del SAI", "État onduleur", "Stato UPS"]],
    [
      "ups.load",
      "%",
      ["UPS load", "Obciążenie UPS", "USV-Auslastung", "Carga del SAI", "Charge onduleur", "Carico UPS"],
    ],
    [
      "ups.load.high",
      "%",
      [
        "High load threshold",
        "Próg wysokiego obciążenia",
        "Hohe Lastschwelle",
        "Umbral de carga alta",
        "Seuil charge élevée",
        "Soglia carico elevato",
      ],
    ],
    [
      "ups.realpower",
      "W",
      [
        "Output power",
        "Moc oddawana",
        "Ausgangswirkleistung",
        "Potencia activa entregada",
        "Puissance active délivrée",
        "Potenza attiva erogata",
      ],
    ],
    [
      "ups.realpower.nominal",
      "W",
      [
        "Nominal real power",
        "Nominalna moc czynna",
        "Nennwirkleistung",
        "Potencia activa nominal",
        "Puissance active nominale",
        "Potenza attiva nominale",
      ],
    ],
    [
      "ups.power",
      "VA",
      [
        "Apparent power",
        "Moc pozorna",
        "Scheinleistung",
        "Potencia aparente",
        "Puissance apparente",
        "Potenza apparente",
      ],
    ],
    [
      "ups.power.nominal",
      "VA",
      [
        "Nominal apparent power",
        "Nominalna moc pozorna",
        "Nennscheinleistung",
        "Potencia aparente nominal",
        "Puissance apparente nominale",
        "Potenza apparente nominale",
      ],
    ],
    ["ups.efficiency", "%", ["Efficiency", "Sprawność", "Wirkungsgrad", "Eficiencia", "Rendement", "Efficienza"]],
    [
      "ups.temperature",
      "°C",
      [
        "UPS temperature",
        "Temperatura UPS",
        "USV-Temperatur",
        "Temperatura del SAI",
        "Température onduleur",
        "Temperatura UPS",
      ],
    ],
    [
      "ups.alarm",
      "text",
      ["UPS alarms", "Alarmy UPS", "USV-Alarme", "Alarmas del SAI", "Alarmes onduleur", "Allarmi UPS"],
    ],
    [
      "ups.beeper.status",
      "text",
      [
        "Beeper status",
        "Stan sygnalizacji dźwiękowej",
        "Signaltonstatus",
        "Estado del avisador",
        "État avertisseur sonore",
        "Stato avvisatore acustico",
      ],
    ],
    [
      "ups.test.result",
      "text",
      [
        "Last self-test result",
        "Wynik ostatniego autotestu",
        "Ergebnis des letzten Selbsttests",
        "Resultado del último autodiagnóstico",
        "Résultat du dernier autotest",
        "Esito ultimo autotest",
      ],
    ],
  ],
  input: [
    [
      "input.voltage",
      "V",
      [
        "Input voltage",
        "Napięcie wejściowe",
        "Eingangsspannung",
        "Tensión de entrada",
        "Tension d’entrée",
        "Tensione ingresso",
      ],
    ],
    [
      "input.voltage.nominal",
      "V",
      [
        "Nominal input voltage",
        "Nominalne napięcie wejściowe",
        "Eingangsnennspannung",
        "Tensión nominal de entrada",
        "Tension nominale d’entrée",
        "Tensione nominale ingresso",
      ],
    ],
    [
      "input.voltage.minimum",
      "V",
      [
        "Minimum input voltage",
        "Minimalne napięcie wejściowe",
        "Minimale Eingangsspannung",
        "Tensión mínima de entrada",
        "Tension minimale d’entrée",
        "Tensione minima ingresso",
      ],
    ],
    [
      "input.voltage.maximum",
      "V",
      [
        "Maximum input voltage",
        "Maksymalne napięcie wejściowe",
        "Maximale Eingangsspannung",
        "Tensión máxima de entrada",
        "Tension maximale d’entrée",
        "Tensione massima ingresso",
      ],
    ],
    [
      "input.frequency",
      "Hz",
      [
        "Input frequency",
        "Częstotliwość wejściowa",
        "Eingangsfrequenz",
        "Frecuencia de entrada",
        "Fréquence d’entrée",
        "Frequenza ingresso",
      ],
    ],
    [
      "input.frequency.nominal",
      "Hz",
      [
        "Nominal input frequency",
        "Nominalna częstotliwość wejściowa",
        "Eingangsnennfrequenz",
        "Frecuencia nominal de entrada",
        "Fréquence nominale d’entrée",
        "Frequenza nominale ingresso",
      ],
    ],
    [
      "input.current",
      "A",
      [
        "Input current",
        "Prąd wejściowy",
        "Eingangsstrom",
        "Corriente de entrada",
        "Courant d’entrée",
        "Corrente ingresso",
      ],
    ],
    [
      "input.current.nominal",
      "A",
      [
        "Nominal input current",
        "Nominalny prąd wejściowy",
        "Eingangsnennstrom",
        "Corriente nominal de entrada",
        "Courant nominal d’entrée",
        "Corrente nominale ingresso",
      ],
    ],
    [
      "input.realpower",
      "W",
      [
        "Input real power",
        "Moc czynna wejściowa",
        "Eingangswirkleistung",
        "Potencia activa de entrada",
        "Puissance active d’entrée",
        "Potenza attiva ingresso",
      ],
    ],
    [
      "input.power",
      "VA",
      [
        "Input apparent power",
        "Moc pozorna wejściowa",
        "Eingangsscheinleistung",
        "Potencia aparente de entrada",
        "Puissance apparente d’entrée",
        "Potenza apparente ingresso",
      ],
    ],
    [
      "input.transfer.low",
      "V",
      [
        "Low transfer voltage",
        "Dolny próg przełączenia",
        "Untere Umschaltspannung",
        "Tensión baja de transferencia",
        "Tension basse de transfert",
        "Tensione bassa di commutazione",
      ],
    ],
    [
      "input.transfer.high",
      "V",
      [
        "High transfer voltage",
        "Górny próg przełączenia",
        "Obere Umschaltspannung",
        "Tensión alta de transferencia",
        "Tension haute de transfert",
        "Tensione alta di commutazione",
      ],
    ],
    [
      "input.transfer.reason",
      "text",
      [
        "Last transfer reason",
        "Powód ostatniego przełączenia",
        "Grund der letzten Umschaltung",
        "Motivo de última transferencia",
        "Motif du dernier transfert",
        "Motivo ultimo trasferimento",
      ],
    ],
  ],
  output: [
    [
      "output.voltage",
      "V",
      [
        "Output voltage",
        "Napięcie wyjściowe",
        "Ausgangsspannung",
        "Tensión de salida",
        "Tension de sortie",
        "Tensione uscita",
      ],
    ],
    [
      "output.voltage.nominal",
      "V",
      [
        "Nominal output voltage",
        "Nominalne napięcie wyjściowe",
        "Ausgangsnennspannung",
        "Tensión nominal de salida",
        "Tension nominale de sortie",
        "Tensione nominale uscita",
      ],
    ],
    [
      "output.frequency",
      "Hz",
      [
        "Output frequency",
        "Częstotliwość wyjściowa",
        "Ausgangsfrequenz",
        "Frecuencia de salida",
        "Fréquence de sortie",
        "Frequenza uscita",
      ],
    ],
    [
      "output.frequency.nominal",
      "Hz",
      [
        "Nominal output frequency",
        "Nominalna częstotliwość wyjściowa",
        "Ausgangsnennfrequenz",
        "Frecuencia nominal de salida",
        "Fréquence nominale de sortie",
        "Frequenza nominale uscita",
      ],
    ],
    [
      "output.current",
      "A",
      [
        "Output current",
        "Prąd wyjściowy",
        "Ausgangsstrom",
        "Corriente de salida",
        "Courant de sortie",
        "Corrente uscita",
      ],
    ],
    [
      "output.current.nominal",
      "A",
      [
        "Nominal output current",
        "Nominalny prąd wyjściowy",
        "Ausgangsnennstrom",
        "Corriente nominal de salida",
        "Courant nominal de sortie",
        "Corrente nominale uscita",
      ],
    ],
    [
      "output.realpower",
      "W",
      [
        "Output real power",
        "Moc czynna wyjściowa",
        "Ausgangswirkleistung",
        "Potencia activa de salida",
        "Puissance active de sortie",
        "Potenza attiva uscita",
      ],
    ],
    [
      "output.power",
      "VA",
      [
        "Output apparent power",
        "Moc pozorna wyjściowa",
        "Ausgangsscheinleistung",
        "Potencia aparente de salida",
        "Puissance apparente de sortie",
        "Potenza apparente uscita",
      ],
    ],
  ],
  device: [
    [
      "device.mfr",
      "text",
      ["Manufacturer", "Producent", "Hersteller", "Fabricante", "Fabricant", "Produttore"],
      ["ups.mfr"],
    ],
    ["device.model", "text", ["Model", "Model", "Modell", "Modelo", "Modèle", "Modello"], ["ups.model"]],
    [
      "device.serial",
      "text",
      ["Serial number", "Numer seryjny", "Seriennummer", "Número de serie", "Numéro de série", "Numero di serie"],
      ["ups.serial"],
    ],
    ["ups.firmware", "text", ["Firmware", "Firmware", "Firmware", "Firmware", "Micrologiciel", "Firmware"]],
    [
      "ups.firmware.aux",
      "text",
      [
        "Auxiliary firmware",
        "Firmware pomocniczy",
        "Zusatz-Firmware",
        "Firmware auxiliar",
        "Micrologiciel auxiliaire",
        "Firmware ausiliario",
      ],
    ],
    [
      "ups.mfr.date",
      "text",
      [
        "UPS manufacture date",
        "Data produkcji UPS",
        "USV-Herstellungsdatum",
        "Fecha de fabricación del SAI",
        "Date de fabrication onduleur",
        "Data produzione UPS",
      ],
    ],
    ["ups.type", "text", ["UPS type", "Typ UPS", "USV-Typ", "Tipo de SAI", "Type d’onduleur", "Tipo UPS"]],
    [
      "device.type",
      "text",
      ["Device type", "Typ urządzenia", "Gerätetyp", "Tipo de dispositivo", "Type d’appareil", "Tipo dispositivo"],
    ],
    [
      "driver.name",
      "text",
      ["NUT driver", "Sterownik NUT", "NUT-Treiber", "Controlador NUT", "Pilote NUT", "Driver NUT"],
    ],
    [
      "driver.version",
      "text",
      [
        "NUT driver version",
        "Wersja sterownika NUT",
        "NUT-Treiberversion",
        "Versión del controlador NUT",
        "Version du pilote NUT",
        "Versione driver NUT",
      ],
    ],
  ],
  environment: [
    [
      "ambient.temperature",
      "°C",
      [
        "Ambient temperature",
        "Temperatura otoczenia",
        "Umgebungstemperatur",
        "Temperatura ambiente",
        "Température ambiante",
        "Temperatura ambiente",
      ],
      ["ambient.0.temperature"],
    ],
    [
      "ambient.humidity",
      "%",
      [
        "Ambient humidity",
        "Wilgotność otoczenia",
        "Luftfeuchtigkeit",
        "Humedad ambiental",
        "Humidité ambiante",
        "Umidità ambiente",
      ],
      ["ambient.0.humidity"],
    ],
  ],
};

export const peanutGroups = Object.entries(definitions).map(([id, definitionsForGroup]) => ({
  id,
  label: groups[id],
  fields: definitionsForGroup.map(([id, unit, label, aliases = []]) => ({ id, unit, label, aliases })),
}));
export const peanutFields = peanutGroups.flatMap(({ fields }) => fields);

// Keep old compact field IDs valid when owners have explicit field selections.
export const compactPeanutFields = [
  ["input_voltage", "input.voltage"],
  ["output_voltage", "output.voltage"],
  ["ups_load", "ups.load"],
  ["ups_realpower", "ups.realpower"],
  ["battery_charge", "battery.charge"],
  ["ups_status", "ups.status"],
];
export const compactPeanutDefaults = compactPeanutFields.slice(0, 4).map(([field]) => field);
export function selectedCompactPeanutFields(value) {
  let fields = value;
  if (typeof fields === "string") {
    try {
      fields = JSON.parse(fields);
    } catch {
      fields = undefined;
    }
  }
  if (!Array.isArray(fields)) return compactPeanutDefaults;
  return fields.map((id) => String(id).replace(/^peanut\./, ""));
}
export const peanutFieldById = Object.fromEntries(peanutFields.map((field) => [field.id, field]));
// Keep the initial detail view useful and compact, while exposing every named parameter.
export const peanutDefaults = [
  "battery.charge",
  "battery.runtime",
  "ups.status",
  "input.frequency",
  "output.frequency",
];
export function selectedPeanutFields(value) {
  if (value === undefined || value === null || value === "") return peanutDefaults;
  const selected = new Set(
    String(value)
      .split(",")
      .map((id) => id.trim()),
  );
  return peanutFields.map(({ id }) => id).filter((id) => selected.has(id));
}
export function peanutFieldSelection(value, id, checked) {
  const selected = new Set(selectedPeanutFields(value));
  if (checked) selected.add(id);
  else selected.delete(id);
  return (
    peanutFields
      .map((field) => field.id)
      .filter((id) => selected.has(id))
      .join(",") || "none"
  );
}

export function peanutRawValue(data, field) {
  for (const id of [field.id, ...field.aliases]) {
    // PeaNUT v1 used underscore keys. Current API uses dotted NUT names.
    for (const name of [id, id.replaceAll(".", "_")]) {
      const reading = data?.[name];
      if (
        (typeof reading === "number" && Number.isFinite(reading)) ||
        (typeof reading === "string" && reading.trim())
      ) {
        return reading;
      }
    }
  }
  return null;
}

function duration(seconds, locale) {
  const whole = Math.floor(seconds);
  const parts = [
    [Math.floor(whole / 3600), "hour"],
    [Math.floor((whole % 3600) / 60), "minute"],
    [whole % 60, "second"],
  ];
  return parts
    .filter(([number, unit]) => number > 0 || (whole === 0 && unit === "second"))
    .map(([number, unit]) =>
      new Intl.NumberFormat(locale, { style: "unit", unit, unitDisplay: "short" }).format(number),
    )
    .join(" ");
}

export function peanutReading(data, field, locale, statusLabel = (value) => value) {
  const reading = peanutRawValue(data, field);
  if (reading === null) return null;
  if (field.unit === "text") {
    const value = String(reading).trim();
    return /^(?:[-—]+|n\/?a|unknown|undefined|null)$/i.test(value) ? null : value;
  }
  if (field.unit === "status")
    return typeof reading === "string" && reading.trim() ? statusLabel(reading.trim()) : null;
  if (typeof reading === "string" && !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(reading.trim())) return null;
  const number = Number(reading);
  if (!Number.isFinite(number) || (number < 0 && !["A", "°C", "W"].includes(field.unit))) return null;
  if (field.unit === "duration") return duration(number, locale);
  const formatted = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(number);
  return field.unit === "number" ? formatted : `${formatted} ${field.unit}`;
}
