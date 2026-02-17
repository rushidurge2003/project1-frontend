import React, { useEffect, useRef, useState } from "react";
import io from "socket.io-client";
import { IconButton, Tooltip } from "@mui/material";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import ScreenShareIcon from "@mui/icons-material/ScreenShare";
import CallEndIcon from "@mui/icons-material/CallEnd";

const socket = io("http://localhost:5000");

const servers = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }]
};

const VideoCall = ({ userData, onLeave }) => {
  const localVideo = useRef();
  const remoteVideo = useRef();
  const peerConnection = useRef(null);
  const localStream = useRef(null);

  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [remoteUserName, setRemoteUserName] = useState("");

  useEffect(() => {
    initialize();

    return cleanup;
  }, []);

  const initialize = async () => {
    peerConnection.current = new RTCPeerConnection(servers);

    // Get camera & mic
    localStream.current = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true
    });

    localVideo.current.srcObject = localStream.current;

    localStream.current.getTracks().forEach(track => {
      peerConnection.current.addTrack(track, localStream.current);
    });

    // Remote stream
    peerConnection.current.ontrack = (event) => {
      remoteVideo.current.srcObject = event.streams[0];
    };

    // ICE
    peerConnection.current.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit("ice-candidate", {
          roomId: userData.room,
          candidate: event.candidate
        });
      }
    };

    // Join room
    socket.emit("join-room", {
      roomId: userData.room,
      userName: userData.name
    });

    // SIGNALING EVENTS
    socket.on("ready", async ({ userName }) => {
      setRemoteUserName(userName);

      const offer = await peerConnection.current.createOffer();
      await peerConnection.current.setLocalDescription(offer);

      socket.emit("offer", {
        roomId: userData.room,
        offer,
        userName: userData.name
      });
    });

    socket.on("offer", async ({ offer, userName }) => {
      setRemoteUserName(userName);

      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(offer)
      );

      const answer = await peerConnection.current.createAnswer();
      await peerConnection.current.setLocalDescription(answer);

      socket.emit("answer", {
        roomId: userData.room,
        answer,
        userName: userData.name
      });
    });

    socket.on("answer", async ({ answer }) => {
      await peerConnection.current.setRemoteDescription(
        new RTCSessionDescription(answer)
      );
    });

    socket.on("ice-candidate", async (candidate) => {
      if (candidate) {
        await peerConnection.current.addIceCandidate(
          new RTCIceCandidate(candidate)
        );
      }
    });
  };

  // Controls
  const toggleAudio = () => {
    const track = localStream.current.getAudioTracks()[0];
    track.enabled = !track.enabled;
    setAudioOn(track.enabled);
  };

  const toggleVideo = () => {
    const track = localStream.current.getVideoTracks()[0];
    track.enabled = !track.enabled;
    setVideoOn(track.enabled);
  };

  const shareScreen = async () => {
    const screenStream = await navigator.mediaDevices.getDisplayMedia({
      video: true
    });

    const screenTrack = screenStream.getVideoTracks()[0];
    const sender = peerConnection.current
      .getSenders()
      .find(s => s.track.kind === "video");

    sender.replaceTrack(screenTrack);

    screenTrack.onended = () => {
      sender.replaceTrack(localStream.current.getVideoTracks()[0]);
    };
  };

  const hangUp = () => {
    cleanup();
    onLeave();
  };

  const cleanup = () => {
    peerConnection.current?.close();
    socket.disconnect();
    localStream.current?.getTracks().forEach(track => track.stop());
  };

  return (
    <div style={styles.container}>
      {/* Remote Video */}
      <div style={styles.remoteWrapper}>
        <video ref={remoteVideo} autoPlay style={styles.remoteVideo} />
        {remoteUserName && (
          <div style={styles.nameTag}>{remoteUserName}</div>
        )}
      </div>

      {/* Local Video */}
      <div style={styles.localWrapper}>
        <video ref={localVideo} autoPlay muted style={styles.localVideo} />
        <div style={styles.nameTag}>{userData.name}</div>
      </div>

      {/* Controls */}
      <div style={styles.controls}>
        <Tooltip title="Mic">
          <IconButton onClick={toggleAudio} style={styles.btn}>
            {audioOn ? <MicIcon /> : <MicOffIcon />}
          </IconButton>
        </Tooltip>

        <Tooltip title="Camera">
          <IconButton onClick={toggleVideo} style={styles.btn}>
            {videoOn ? <VideocamIcon /> : <VideocamOffIcon />}
          </IconButton>
        </Tooltip>

        <Tooltip title="Screen Share">
          <IconButton onClick={shareScreen} style={styles.btn}>
            <ScreenShareIcon />
          </IconButton>
        </Tooltip>

        <Tooltip title="Hang Up">
          <IconButton onClick={hangUp} style={styles.hangup}>
            <CallEndIcon />
          </IconButton>
        </Tooltip>
      </div>
    </div>
  );
};

const styles = {
  container: {
    height: "100vh",
    width: "100vw",
    background: "#1c1f2e",
    position: "relative"
  },
  remoteWrapper: {
    height: "100%",
    width: "100%",
    position: "relative"
  },
  remoteVideo: {
    width: "100%",
    height: "100%",
    objectFit: "cover"
  },
  localWrapper: {
    position: "absolute",
    bottom: 120,
    right: 30,
    width: 250,
    borderRadius: 12,
    overflow: "hidden",
    border: "2px solid white"
  },
  localVideo: {
    width: "100%"
  },
  nameTag: {
    position: "absolute",
    bottom: 8,
    left: 8,
    background: "rgba(0,0,0,0.6)",
    color: "#fff",
    padding: "4px 8px",
    borderRadius: 6,
    fontSize: 14
  },
  controls: {
    position: "absolute",
    bottom: 30,
    width: "100%",
    display: "flex",
    justifyContent: "center",
    gap: 20
  },
  btn: {
    background: "#ffffff"
  },
  hangup: {
    background: "#e53935",
    color: "#fff"
  }
};

export default VideoCall;
