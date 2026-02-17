import React, { useState } from "react";
import { TextField, Button, Paper, Typography } from "@mui/material";

const Login = ({ onJoin }) => {
  const [name, setName] = useState("");
  const [room, setRoom] = useState("");

  const handleJoin = () => {
    if (!name || !room) return;
    onJoin({ name, room });
  };

  return (
    <div style={styles.container}>
      <Paper elevation={6} style={styles.card}>
        <Typography variant="h4" gutterBottom>
          Join Video Call
        </Typography>

        <TextField
          label="Your Name"
          fullWidth
          margin="normal"
          value={name}
          onChange={(e) => setName(e.target.value)}
        />

        <TextField
          label="Room ID"
          fullWidth
          margin="normal"
          value={room}
          onChange={(e) => setRoom(e.target.value)}
        />

        <Button
          variant="contained"
          fullWidth
          size="large"
          style={{ marginTop: 20 }}
          onClick={handleJoin}
        >
          Join Call
        </Button>
      </Paper>
    </div>
  );
};

const styles = {
  container: {
    height: "100vh",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    background: "linear-gradient(135deg, #667eea, #764ba2)"
  },
  card: {
    padding: 40,
    width: 400,
    borderRadius: 20
  }
};

export default Login;
