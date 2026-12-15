import test from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";
import { verifySchedulerToken } from "../server/telegram/scheduler-auth.js";

test("scheduler tokens are signed, short-lived and restricted to this repository, workflow, branch and route", async () => {
    const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
    const jwk = { ...publicKey.export({format:"jwk"}), kid:"test", alg:"RS256", use:"sig" };
    const at = 1797345000;
    const claims = { iss:"https://token.actions.githubusercontent.com", aud:"https://sunmeat.dev/api/telegram/prepare",
        repository:"sunmeat/me", repository_id:"1405371445", repository_owner_id:"7753892", ref:"refs/heads/master",
        workflow_ref:"sunmeat/me/.github/workflows/telegram-scheduler.yml@refs/heads/master",
        sub:"repo:sunmeat/me:ref:refs/heads/master", event_name:"schedule", iat:at, nbf:at, exp:at+300 };
    const encode = x => Buffer.from(JSON.stringify(x)).toString("base64url");
    const token = (patch={}) => {
        const data=encode({alg:"RS256",kid:"test"})+"."+encode({...claims,...patch});
        return data+"."+sign("RSA-SHA256",Buffer.from(data),privateKey).toString("base64url");
    };
    const options={now:()=>at*1000,useCache:false,fetcher:async()=>Response.json({keys:[jwk]})};
    assert.equal(await verifySchedulerToken(token(),"prepare",options),true);
    assert.equal(await verifySchedulerToken(token(),"publish",options),false);
    for(const patch of [{repository_id:"9"},{ref:"refs/heads/other"},{workflow_ref:"other"},{exp:at-1},{event_name:"pull_request"}])
        assert.equal(await verifySchedulerToken(token(patch),"prepare",options),false);
    const forged=token().split("."); forged[2]=Buffer.alloc(256).toString("base64url");
    assert.equal(await verifySchedulerToken(forged.join("."),"prepare",options),false);
});
