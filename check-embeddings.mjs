import {semantic} from './semantic.mjs'
const result=await semantic("Example Student\nProjects\nBuilt weekly sales dashboards showing revenue changes.\nDesigned mobile application layouts for smartphones.","Create visual reports to explain sales trends.")
if(!result.matches[0]?.source.includes("sales"))throw Error("Embedding self-test failed")
console.log("Local MiniLM test passed. Cosine similarity:",result.matches[0].similarity)
