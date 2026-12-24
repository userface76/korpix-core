import test from "node:test";
import assert from "node:assert/strict";
import {admin} from "../src/admin.js";
const base="https://example.com/api/v1/admin/";
test("all admin routes deny unauthenticated access",async()=>{for(const p of ["reports","evidence/a","reports/a"]){assert.equal((await admin(new Request(base+p),{})).status,401)}});
test("authorized request fails closed without DB",async()=>{const token="a".repeat(32);assert.equal((await admin(new Request(base+"reports",{headers:{Authorization:"Bearer "+token}}),{KTI_ADMIN_TOKEN:token})).status,503)});
test("invalid status filter rejected",async()=>{const token="a".repeat(32);assert.equal((await admin(new Request(base+"reports?status=red",{headers:{Authorization:"Bearer "+token}}),{KTI_ADMIN_TOKEN:token,DB:{}})).status,400)});
