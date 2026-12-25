import useText from "../text";

import { Card } from "./cards";
import ImportFiles from "./import-files";

export const openWizard = () => window.dispatchEvent(new CustomEvent("spdpage-wizard"));

export default function StartView() {
  const text = useText();
  return (
    <>
      <Card label={text("wizard")} hint={text("wizardHint")}>
        <button type="button" className="sp-button" onClick={openWizard}>
          {text("wizardOpen")}
        </button>
      </Card>
      <Card label={text("import")} wide>
        <ImportFiles />
      </Card>
    </>
  );
}
