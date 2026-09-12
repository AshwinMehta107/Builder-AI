import React, { useEffect } from 'react'

const SandpackErrorMonitor = ({
    onErrorChanged
}) => {
    const SandpackErrorMonitor = ({onErrorChanges}} => {
     const {sandpack} = useSandpack()
     const{error} = sandpack;

     useEffect =(()=>{
        if(error){
            const msg = error.message || "";
            const isNetworkError =
            msg.includes("Failed to fetch") ||
            msg.includes("col.csbops.io") ||
            msg.includes("Err_CONNECTION_TIMED_OUT") ||
            msg.includes("net::ERR");

            if(isNetworkError){
                onErrorChange(false);
                return 
            }
        }
         onErrorChange(true)
     },[error,onErrorChange])
     return null
}
    
export default SandpackErrorMonitor