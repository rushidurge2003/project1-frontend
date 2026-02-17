import React, { useState } from "react";
import Login from "./pages/Login";
import VideoCall from "./pages/VideoCall";

function App() {
  const [userData, setUserData] = useState(null);

  return (
    <>
      {!userData ? (
        <Login onJoin={(data) => setUserData(data)} />
      ) : (
        <VideoCall userData={userData} onLeave={() => setUserData(null)} />
      )}
    </>
  );
}

export default App;
