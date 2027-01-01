import Block from "components/services/widget/block";
import Container from "components/services/widget/container";
import { useTranslation } from "next-i18next/pages";

import useWidgetAPI from "utils/proxy/use-widget-api";
import withWidgetFields from "utils/widget-fields";

const usual = ["albums", "photos", "videos", "people"];
const all = [...usual, "favorites", "review", "places", "countries", "live", "folders", "archived"];

export default function Component({ service: configured }) {
  const { t } = useTranslation();

  const service = withWidgetFields(configured, usual);

  const { data: photoprismData, error: photoprismError } = useWidgetAPI(service.widget);

  if (photoprismError) {
    return <Container service={service} error={photoprismError} />;
  }

  return (
    <Container service={service}>
      {all.map((name) => (
        <Block
          key={name}
          label={`photoprism.${name}`}
          value={
            photoprismData &&
            // An older PhotoPrism does not count everything.
            (Number.isFinite(photoprismData[name]) ? t("common.number", { value: photoprismData[name] }) : null)
          }
        />
      ))}
    </Container>
  );
}
