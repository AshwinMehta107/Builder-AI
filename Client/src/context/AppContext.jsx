import { createContext, useContext, useEffect, useState } from "react";
import api from "../api/api";

const AppContext = createContext(undefined);

export function AppContextProvider({ children }) {


      // Auth States
  const [user, setUser] = useState(null)
  const [loadingUser,setLoadingUser] = useState(true); 

//  Auth Actions

  useEffect(()=>{
    const checkSession = async () => {
      try {
        const { data } = await api.get("/api/auth/me")
        // setUser(data.user)
      } catch {
        setUser(null)
      } finally {
        setLoadingUser(false)
      }
    }

    checkSession()
  }, [])
  
  return (
<AppContext.Provider value={{user,loadingUser}}>{children}</AppContext.Provider>
  )
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useAppContext must be uesd within an AppContext");
  }
  return context;
}
