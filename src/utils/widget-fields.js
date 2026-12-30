// The fields chosen for a widget, or its usual ones when nothing was chosen. An empty list means that no field is wanted.
export default function withWidgetFields(service, defaultFields) {
  return {
    ...service,
    widget: {
      ...service.widget,
      fields: [...(service.widget.fields ?? defaultFields)],
    },
  };
}
