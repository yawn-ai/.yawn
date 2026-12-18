// SPDX-License-Identifier: MIT
import { readFileSync } from "node:fs"
import assert from "node:assert/strict"
import test from "node:test"
import Ajv2020 from "ajv/dist/2020.js"
import { conversationPath, reviewSelection } from "../lib/participant-selection-v1.mjs"
const read = f => JSON.parse(readFileSync(new URL("../"+f,import.meta.url),"utf8"))
const ajv = new Ajv2020({strict:true})
const validPacket = ajv.compile(read("schemas/participant-selection.v1.schema.json"))
const validPicture = ajv.compile(read("schemas/participant-picture.v1.schema.json"))
const {selection,slot} = read("fixtures/participant-selection.v1.json")
const actor="3".repeat(32),parent="4".repeat(32),project="5".repeat(32)
const local={actor,owner:actor,local:true,human:true,role:"owner",company:parent,approvedCompanies:new Set([parent,project]),
  revision:4,expectedRevision:4,message:slot.message,slot,takenBack:false}

test("a missing picture is evidence about a slot and includes no bytes or permission",()=>{
  assert.ok(validPacket(selection));assert.ok(validPicture(slot))
  for (const company of [parent,project]) assert.deepEqual(reviewSelection(selection,{...local,company}),{view:"missing",canShare:false,canDelegate:false})
  for(const [state,evidence,view] of [["saved","export_id","saved"],["matched","independent_metadata","labelled_match"],["possible","review_needed","review"]]){
    const item={...slot,state,evidence}
    assert.ok(validPicture(item))
    assert.equal(reviewSelection(selection,{...local,slot:item}).view,view)
    assert.equal(validPicture({...slot,state}),false)
    assert.equal(reviewSelection(selection,{...local,slot:{...slot,state}}).view,"unavailable")
  }
  const messageOnly={...selection,source:{service:"signal",message:slot.message}}
  assert.ok(validPacket(messageOnly))
  assert.equal(reviewSelection(messageOnly,local).view,"message")
})
test("neither a schema nor a path grants access",()=>{
  for(const diff of [{local:false},{human:false},{actor:project},{owner:undefined},{company:actor},{role:"operator"},{takenBack:true},{revision:3},{revision:-1,expectedRevision:-1},{message:actor},{approvedCompanies:new Set()},{slot:{...slot,message:actor}},{slot:{...slot,picture:actor}},{slot:{...slot,canShare:true}},{slot:undefined}]){
    assert.equal(reviewSelection(selection,{...local,...diff}).view,"unavailable")
  }
  for(const diff of [{includeMedia:true},{canDelegate:true},{authority:"owner"},{question:"  "},{question:"x".repeat(501)},{text:"raw"},{worker:"grant"},{source:{...selection.source,message:"../file"}},{source:{...selection.source,path:"source.gif"}}]){
    assert.equal(validPacket({...selection,...diff}),false)
    assert.equal(reviewSelection({...selection,...diff},local).view,"unavailable")
  }
  for(const diff of [{canDelegate:true},{canShare:true},{includeMedia:true},{file:"photo"},{raw:"bytes"},{message:"file"}]){
    assert.equal(validPicture({...slot,...diff}),false)
    assert.equal(reviewSelection(selection,{...local,slot:{...slot,...diff}}).view,"unavailable")
  }
})
test("one canonical source can appear in several project views",()=>{
  assert.equal(conversationPath("owner","artist"),"yawn-ai/yawn-company/signals/users/owner/chat/artist")
  for(const peer of ["","..","artist/..","artist?x","artist\\..","owner","con","lpt1","ümlaut",null])assert.equal(conversationPath("owner",peer),null)
})
