import { Project } from "../models/Project.js";
import { reviseProject } from "../services/ai.js";
import {applyOperations} from "../services/diff.js";


export function buildManifest( files ){
     const manifest = [];
     for ( const [path , entry ] of Object.entries(files || {})){
        manifest.push({path,hash:entry.hash, size:entry.content.length})
     }
     return manifest;
}
//POST /api /project/:id/chat


// Send a revision prompt and return updated project.
export async function chat(req,res){
    const { prompt } = req.body;

    if(!prompt || typeof prompt !== "string"){
        res.status(400).json({error:"prompt is required "});
        return;
    }

    if(!req.user){
        res.status(401).json({error:"Unauthorized"});
        return;
    }

    const project = await Project.findOne({_id: req.params.id, owner: req.user.userId});

    if(!project){
        res.status(404).json({ error:"project not found"});
        return;
    }


    // Set status to revising and save user prompt immediately
    project.status = "revising";
    project.messages.push({role:"user", content:prompt, timestamp:new Date()});
    await project.save();
    try{
        //Build compactmanifest (past + hash + size) instead of sending all code 

        const manifest = buildManifest(project.files);

        //Includes All file contents so the AI can do do accurate search/ replace.

        const relevantFiles = {};
        for (const [path, entry] of Object.entries(project.files || {})) {
          relevantFiles[path] = entry.content;
        }


        // Recent message for context (last 4 max)
const recentMessage = project.messages.slice(-4).map((m)=>({
    role:m.role,
    content:m.content,
}))


//Call AI with manifest + relavant files 
  const result = await reviseProject(prompt, manifest, relevantFiles, recentMessage);

  console.log(`[AI] Got ${result.operations.length} operation(s): ${result.description}`);

  //Apply operation to file map
  const { files: updatedFiles, applied, errors } = applyOperations(project.files, result.operations);

  if(errors.length > 0){
    console.warn('[Diff] errors applying operations:',errors);
  }

  //update project in DB
  project.files = updatedFiles;
  project.markModified("files");
  project.version += 1;
  project.status = "completed";
  project.messages.push({role:"assistant",
    content: result.description + (errors.length > 0 ? `\n\nSome operations failed: ${errors.join(", ")}` : ""),
  });


  await project.save();

//Return updated project 
const filesObj = {};
for (const [path, entry] of Object.entries(project.files || {})) {
    filesObj[path] = entry.content;
}
res.json({
    _id:project._id,
    name:project.name,
    description : project.description,
    files:filesObj,
    messages:project.messages,
    version:project.version,
    status:project.status,
    applied,
    errors,
    aiDescription:result.description,
})

}catch (err){
       console.error(`[AI Revision Error] ${err.message}`);
       project.status = "completed";
       project.error = err.message || "Failed to process revision request";
       project.messages.push({
           role: "assistant",
           content: `Revision could not be completed: ${project.error}`,
           timestamp: new Date(),
       });
       await project.save();
       res.status(500).json({error:err.message || "Failed to process revision request"});
    }
}
