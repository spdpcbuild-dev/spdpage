import { describe, expect, it } from "vitest";

import { containerMetadata, enrichApplications } from "./discovery-enrichment";

const sample = (id, name, port) => ({
  Id: id,
  Names: [`/${name}`],
  Ports: [{ IP: "0.0.0.0", PublicPort: port, PrivatePort: 80, Type: "tcp" }],
  Labels: { "com.docker.compose.project": "media", "com.docker.compose.service": name, password: "SECRET" },
});
const app = (address) => ({ dns: "photos.example.test", upstream: { address } });
describe("optional Docker enrichment", () => {
  it("matches exact IP and published port, not the name or container ID; never returns other labels", () => {
    const a = containerMetadata([sample("id1", "photos", 8080)], "192.0.2.1", "Host A");
    const b = containerMetadata([sample("id2", "photos", 8080)], "192.0.2.2", "Host B");
    const result = enrichApplications([app("192.0.2.2:8080"), app("192.0.2.3:8080")], [...a, ...b]);
    expect(result[0].metadata).toEqual({ host: "Host B", container: "photos", stack: "media", service: "photos" });
    expect(result[1].metadata).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain("SECRET");
  });
  it("does not guess a host for wildcard binds or select between different matching containers", () => {
    const unknown = containerMetadata([sample("id1", "photos", 8080)], null, "socket");
    const a = containerMetadata([sample("id2", "photos", 8080)], "192.0.2.1", "Host A");
    const b = containerMetadata([sample("id3", "other", 8080)], "192.0.2.1", "Portainer");
    expect(enrichApplications([app("192.0.2.1:8080")], unknown)[0].metadata).toBeUndefined();
    expect(enrichApplications([app("192.0.2.1:8080")], [...a, ...b])[0].metadata).toBeUndefined();
  });
});
