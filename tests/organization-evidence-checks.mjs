import assert from "node:assert/strict";
import { analyzeOrganizationStructure as analyze } from "../js/modules/organization/organization-structure-engine.mjs";

const baseline = {
  companyName: "Synthetic Organization", industry: "Professional services", email: "synthetic@example.invalid",
  employees: 60, expectedEmployees: 60, managerCount: 8, reportingLevels: 2, founderDirectReports: 5,
  locations: 1, departments: ["Operations","Sales","Product"],
  functionOwnership: ["Operations","Sales","Product"].map(name=>({name,ownership:"clear-owner"})),
  managerRole:"manager-only", workComplexity:"routine", workStandardization:"high",
  teamIndependence:"high", coachingIntensity:"low", roleClarity:"clear", decisionRights:"clear",
  governanceCadence:"weekly", coordinationFriction:"low", founderDecisions:"none", expansion:"none",
  confirmedAt:"2026-12-21T00:00:00Z"
};
const high = {managerRole:"hands-on-specialist", workComplexity:"complex", workStandardization:"low",teamIndependence:"low",coachingIntensity:"high"};
const unknown = {managerRole:"dont-know",workComplexity:"dont-know",workStandardization:"dont-know",teamIndependence:"dont-know",coachingIntensity:"dont-know"};
const f = (a,id) => a.findings.find(x=>x.id==="ORG-"+id+"-001");
const status = (id,want) => a=>assert.equal(f(a,id).status,want);
const notStable = id => a=>assert.notEqual(f(a,id).status,"stable");
const cases = [
 ["01","Balanced complete facts",{},a=>assert.equal(a.statusSummary.stable,10)],
 ["02","One clear ownership gap",{functionOwnership:[{name:"Operations",ownership:"unclear"},{name:"Sales",ownership:"clear-owner"},{name:"Product",ownership:"clear-owner"}]},status("OWNERSHIP","watch")],
 ["03","Two functions lack owners",{functionOwnership:[{name:"Operations",ownership:"unclear"},{name:"Sales",ownership:"unclear"},{name:"Product",ownership:"clear-owner"}]},status("OWNERSHIP","action")],
 ["04","All ownership unmapped",{functionOwnership:[]},status("OWNERSHIP","needs-information")],
 ["05","Unclear role boundaries",{roleClarity:"unclear"},status("CLARITY","action")],
 ["06","Mixed decision ownership",{decisionRights:"mixed"},status("DECISIONS","watch")],
 ["07","No recurring governance review",{governanceCadence:"none"},status("GOVERNANCE","action")],
 ["08","High coordination friction",{coordinationFriction:"high"},status("COORDINATION","action")],
 ["09","Founder has many direct reports",{founderDirectReports:12},status("FOUNDER","action")],
 ["10","Three founder approval categories",{founderDecisions:"Hiring, pricing, budget"},status("DECISIONS","action")],
 ["11","Large flat organization",{employees:45,reportingLevels:0},status("REPORTING","action")],
 ["12","Several reporting layers at small scale",{employees:45,reportingLevels:5},status("REPORTING","watch")],
 ["13","Missing managers",{managerCount:null},status("CAPACITY","needs-information")],
 ["14","No managers in 60-person firm",{managerCount:0},status("CAPACITY","action")],
 ["15","Missing future headcount",{expectedEmployees:null},status("GROWTH","needs-information")],
 ["16","Doubling planned workforce",{expectedEmployees:120},status("GROWTH","action")],
 ["17","Four current sites plus more sites planned",{locations:4,expansion:"Open new location"},status("LOCATION","action")],
 ["18","Lower support load and 12:1 ratio",{employees:96,managerCount:8},status("CAPACITY","stable")],
 ["19","High support load and 12:1 ratio",{employees:96,managerCount:8,...high},status("CAPACITY","action")],
 ["20","Unknown context with 12:1 ratio",{employees:96,managerCount:8,...unknown},status("CAPACITY","needs-information")],
 ["21","High-support-load 7.5:1 ratio should not bypass contextual watch guardrail",{...high},status("CAPACITY","watch")],
 ["22","Future growth stability cannot be established with zero managers",{managerCount:0,expectedEmployees:66},notStable("GROWTH")],
 ["23","Future growth stability cannot be established with unknown managers",{managerCount:null,expectedEmployees:66},notStable("GROWTH")],
 ["24","More managers than employees is inconsistent",{managerCount:61},notStable("CAPACITY")],
 ["25","Only 1 of 3 functions mapped should not claim broad accountability",{functionOwnership:[{name:"Operations",ownership:"clear-owner"}]},notStable("OWNERSHIP")],
 ["26","Explicit negation of founder approvals should not produce decision risk",{founderDecisions:"No founder approval required for hiring, pricing or budget"},status("DECISIONS","stable")],
 ["27","Explicit negation of location expansion should not produce a warning",{expansion:"No new location planned"},status("LOCATION","stable")],
 ["28","A noninteger manager count should not produce reassuring capacity",{managerCount:7.5},notStable("CAPACITY")],
 ["29","Missing basic facts should remain unknown",{employees:null,locations:null},a=>{assert.equal(f(a,"CAPACITY").status,"needs-information");assert.equal(f(a,"LOCATION").status,"needs-information");assert.equal(a.factRegistry["workforce.totalEmployees"].status,"missing");}],
 ["30","Scenario without current managers must be unavailable",{managerCount:null},a=>{assert.equal(a.scenario.available,false);assert.equal(a.scenario.projectedStatus,"needs-information");assert.match(a.scenario.disclaimer,/not a forecast/i);}],
 ["31","Small ratio alone cannot establish stable management context",{...unknown},status("CAPACITY","needs-information")],
 ["32","Negative founder clause with explicit exception is not blanket absent",{founderDecisions:"No founder approval required for hiring, but pricing requires approval"},notStable("DECISIONS")],
 ["33","Negative expansion clause with explicit exception is not blanket absent",{expansion:"No new location planned, but office expansion is planned"},notStable("LOCATION")],
 ["34","Zero manager count is preserved as confirmed, not missing",{managerCount:0},a=>{assert.equal(a.facts.peopleManagerCount,0);assert.equal(a.factRegistry["organization.peopleManagerCount"].status,"confirmed");}],
 ["35","A watchpoint with missing facts cannot certify the overall structure",{managerCount:null,founderDirectReports:null,roleClarity:"dont-know",decisionRights:"mixed"},a=>{assert.ok(a.statusSummary["needs-information"]>0);assert.doesNotMatch(a.reportModel.executiveSummary,/broadly workable/i);assert.match(a.reportModel.executiveSummary,/more information/i);}]
];
let passed=0;
for(const [id,name,overrides,probe] of cases){
 try{
   const data={...baseline,...overrides,companyName:"Synthetic "+id};
   const a=analyze(data), b=analyze(data);
   assert.equal(a.findings.length,10);
   assert.equal(Object.values(a.statusSummary).reduce((x,y)=>x+y,0),10);
   assert.deepEqual(a.findings,b.findings);
   assert.deepEqual(a.scenario,b.scenario);
   assert.equal(a.reportModel.company.name,data.companyName);
   assert.equal(a.authority,"deterministic-structural-prototype");
   assert.ok(Object.values(a.boundaries).every(v=>v===false));
   for(const finding of a.findings){
     assert.ok(finding.sources.length && finding.ruleVersion && finding.action && finding.whyItMatters);
     assert.ok(["action","watch","stable","needs-information"].includes(finding.status));
   }
   probe(a);passed++;
   console.log("PASS",id,name);
 }catch(e){console.log("FAIL",id,name,"—",e.message.replaceAll("\n"," ").trim());}
}
console.log("Audit summary:",passed+"/"+cases.length+" passed;",cases.length-passed,"failed. This is a preliminary synthetic rule audit, not independent expert approval.");
process.exitCode=passed===cases.length?0:1;
