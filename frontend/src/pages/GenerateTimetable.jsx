import { useState } from "react";
import axios from "axios";

export default function GenerateTimetable() {
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  const generateTimetable = async () => {
    try {
      setLoading(true);

      const response = await axios.post(
        "http://localhost:5000/api/timetables/generate",
        {
          department: "Computer Science"
        }
      );

      setResult(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Generation failed:", error);
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: "30px" }}>
      <h2>AI Timetable Generator</h2>

      <button onClick={generateTimetable}>
        {loading ? "Generating..." : "Generate Timetable"}
      </button>

      {result && (
        <div style={{ marginTop: "20px" }}>
          <h3>Generated Timetable:</h3>
          <pre>{JSON.stringify(result, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}