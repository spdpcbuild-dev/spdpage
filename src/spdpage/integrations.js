// Service widgets that Homepage does not have. Each one also needs a chapter in docs/integrations.md and
// docs/integrations.pl.md. Texts are [English, Polish]; the other languages are in languages/*.js.
export const integrations = {
  netmap: {
    help: [
      "In NetMap open Profile > API keys, create a key and copy it at once: it is shown only then. A user with the Viewer role is enough.",
      "W NetMapie otwórz Profile > API keys, utwórz klucz i od razu go skopiuj: widać go tylko wtedy. Wystarczy użytkownik z rolą Viewer.",
    ],
  },
};

export const guideFor = (type, language) =>
  `https://github.com/spdpcbuild-dev/spdpage/blob/latest/docs/integrations${String(language).startsWith("pl") ? ".pl" : ""}.md#${type}`;
