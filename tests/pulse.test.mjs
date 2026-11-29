import test from "node:test";
import assert from "node:assert/strict";
import {PULSE_COPY,PULSE_URL,pulseDescription} from "../src/pulse-copy.js";
import {SUPPORTED_LANGUAGES} from "../src/language-routing.js";
import {SITES} from "../src/data.js";
test("Pulse appears once as the seventeenth portfolio project, with every language",()=>{
    assert.equal(SITES.length,17);
    const projects=SITES.filter(site=>site.id==="sunmeat-pulse");
    assert.equal(projects.length,1);
    assert.equal(projects[0].url,PULSE_URL);
    assert.deepEqual(Object.keys(PULSE_COPY).sort(),[...SUPPORTED_LANGUAGES].sort());
    for(const language of SUPPORTED_LANGUAGES)assert.ok(pulseDescription(language).includes(".NET"));
});
