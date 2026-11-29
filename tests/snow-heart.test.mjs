import test from "node:test";
import assert from "node:assert/strict";
import {heartBounds,heartScale} from "../src/snow-heart-physics.js";
test("snow contacts the visible heart and its surface moves with the beat",()=>{
    const left=heartBounds(184),right=heartBounds(256),center=heartBounds(220);
    assert.ok(left&&right&&center);
    assert.ok(left[0]<center[0]&&right[0]<center[0]);
    assert.ok(center[1]>220);
    assert.equal(heartBounds(100),null);
    assert.ok(heartBounds(184,1.14)[0]<left[0]);
    assert.ok(heartScale(.115,true)>heartScale(.115,false));
    assert.equal(heartScale(.8,true),1);
});
