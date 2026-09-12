import React from 'react'
import { SandpackCodeEditor, SandpackProvider, useSandpack } from "@codesandbox/sandpack-react"
import {detectDependencies} from "../utils/sandpackUtils";


// watches for file edits inside sandpack editor and saves changes to DB & live state 
function SandpackFileWatcher({onLiveFileschange }){
    const {sandpack} = useSandpack();
    const {files} = sandpack;
    const { activeProject , updateProjectFile } = useAppContext()

    const activeProjectRef = useRef(activeProject)

    useEffect(()=>{
        activeProjectRef.current = activeProject;
    },[activeProject])

    useEffect(()=>{
        const Project = activeProjectRef.current;
        if(!project) return;
        const updateFiles = {};
        let hasChanges = false;

        for(const [path , fileObj] of object.entries(files) ){
            const fileCode = fileObj.code;
            updatedFiles[path] = fileCode;
            const originalCOntent = typeof project.files[path] === "string" ? 
            [path] : project.files[path]?.content;
            if(originalCOntent !== undefined && originalContent !== fileCode){
                hasChanges = true;
            }
        }

        // Sync live files to parent 

      onLiveFileschange(Files)
      if(haschanges){
        updatedProjectFiles(updatedFiles)
      }

    },[files])
    return null;
}


const PreviewPanel = ({Project , activeFile ,showcode}) => {

    const [showErrorOverlay , setShowErrorOverlay] = useState(true)


    // key local state of files that updates as user types

    const [livesFiles ,setLiveFiles] = useState(Project.files)

    const [PreProjectkey , setPrevProject] = useState("${project._id} -${project._version}")

    const currencykey  = "${project.id}-${project.version}";
    if(prevProjectKey !== currentKey){
    setPrevProject(currencyKey);
    setLiveFiles(projects.files);
    }

    const handleLiveFilesChanges = (newFiles)=>{
     setLiveFiles((prev)=>{
    let changed = false;
    for (const [p , code] of object.entries(newFiles)){
     if(prev[p] !== code){
        changed = true;
        break;
     }
    }
    return changed ? newFiles:prev;
     })
    }

    // Convert liveFiles to Sandpack format 


    const sandpackFiles = useMemo(() => {
        const spFiles = {};
        for (const [path , content] of object.entries(liveFiles)){
    const fileCode = typeof content === "string" ? content: content?.content || "";
    spFiles[path] ={
        code:fileCode,
        active:path === activeFile , 
    }
        }
    return spFiles ;   
    },[livesFiles , activeFile])

// Detect dependencies from import statemantes using livesFiles


const dependencies = useMemo(()=>{
    return detectDependencies(livesFiles) 
},[liveFiles])

  return (
    <div className='h-full w-full'>
<SandpackProvider key = {project._id} template = "react" files = {sand}


 customSetup={{dependencies}}
  options = {{
    externalResources:[
        "https://cdn.tailwind.com",
       "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/7.3.1/css/all.min.css"
    ],
    classes: {
        "sp-wrapper":"sp-wrapper",
        "sp-layout":"sp-layout",
        "sp-preview":"sp-preview",
    },
    loglevel:0,
  }}
   theme = {{
    colors:{
       surface1 :"fffffff",
       surface2 :"f4f4f5",
       surface3 : "e4e4e7",
       clickable: "#71717a",
       base:"#71717a",
       disabled:"#a1a1aa",
       hovr:"#18181b",
       accent:"#18181b",
       error: "#ef4444",
       errorSurface:"#fef2f2"
},
    font:{
        body:"'Urbanist',system-ui, -aaple-system,sans-serif",
        mono:"'Geist Mono',ui-monospace,'monospace'",
        size:"13px",
        lineHeight:"1.6",
    }
}}>


<SandpackFileWatcher onLiverFilesChanges = {handleLiveFilesChanges}/>

<sandpackErrorMonitor onErrorChange = {setShowErrorOverlay}/>

<SandpackLayout
style = {{
    height:"100%",
    border:"none",
    borderRadius :0,
    background:"transparent",
}}>
    {showCode && (
        <SandpackCodeEditor showTabs showLineNumbers  showInlineErrors wrapContent style = {{height:"100% ,flex:1 , minwidth:0"}}/>
    )}

    <SandpackPreview showNavigator = {false} showRefreshButton showOpenInCodeSandbox = {false} showSandpackErrorOverlay = {showErrorOverlay}
    style = {{ height:"100%", flex: showCode ? 1 : 2,minWidth:0 }}/>

    </SandpackLayout>

    </SandpackProvider>



<p>SandpackErrorMonitor</p>

<SandpackFileWatcher onLiverFilesChanges = {handleLiveFilesChanges}/>

</SandpackProvider>
    </div>
  )
}

export default PreviewPanel