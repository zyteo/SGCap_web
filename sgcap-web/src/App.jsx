import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API_URL =
  "https://activesg.gov.sg/api/trpc/pass.getFacilityCapacities?input=%7B%22json%22%3Anull%2C%22meta%22%3A%7B%22values%22%3A%5B%22undefined%22%5D%7D%7D";
const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

const COLORS = {
  bg: "#282d36",
  searchBg: "#39414f",
  text: "#ffffff",
  red: "#FF0000",
  green: "#339933",
  yellow: "#ffcc00",
  black: "#000000",
};

const INCLUSIVE_GYMS = [
  "Ang Mo Kio Community Centre",
  "Enabling Village",
  "Serangoon Central",
  "ActiveSG Hockey Village @ Boon Lay",
  "Bukit Canberra",
  "Heartbeat @ Bedok",
  "Jurong Lake Gardens",
  "Tampines",
  "Toa Payoh",
  "Choa Chu Kang",
  "Delta",
  "Jurong East",
  "Jurong West",
  "Woodlands",
  "Yio Chu Kang",
  "Teck Ghee",
];

const INCLUSIVE_SWIMS = [
  "Delta",
  "Bukit Canberra",
  "Heartbeat @ Bedok ActiveSG",
  "Jurong Lake Gardens Pool",
  "Jurong West",
  "Tampines",
  "Pasir Ris",
  "Sengkang",
];

function sortAlpha(list) {
  return [...list].sort((a, b) =>
    a.name.toLowerCase().localeCompare(b.name.toLowerCase())
  );
}

function normalizeData(raw) {
  const gyms = (raw?.gymFacilities || []).map((item) => {
    let name = item.name
      .replace("ActiveSG Gym @ ", "")
      .replace(" ActiveSG Gym", "")
      .replace(" Gym", "")
      .replace("ActiveSG Sport Park @ ", "")
      .replace("ActiveSG Hockey Village @ ", "");

    const isInclusive = INCLUSIVE_GYMS.includes(name);
    return {
      ...item,
      name: isInclusive ? `${name} (Inclusive)` : name,
      isInclusive,
    };
  });

  const swims = (raw?.swimFacilities || []).map((item) => {
    let name = item.name
      .replace(" Swimming Complex", "")
      .replace("ActiveSG Sport Park @ ", "");

    const isInclusive = INCLUSIVE_SWIMS.includes(name);
    return {
      ...item,
      name: isInclusive ? `${name} (Inclusive)` : name,
      isInclusive,
    };
  });

  return {
    timestamp: raw?.timestamp,
    GYM: sortAlpha(gyms),
    SWIM: sortAlpha(swims),
  };
}

function getCapacityColor(value) {
  if (value > 59) return COLORS.red;
  if (value > 40) return COLORS.yellow;
  return COLORS.green;
}

export default function App() {
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("LOADING");
  const [tab, setTab] = useState("GYM");
  const [search, setSearch] = useState("");
  const [letter, setLetter] = useState("ALL");
  const [inclusiveOnly, setInclusiveOnly] = useState(false);

  useEffect(() => {
    axios
      .get(API_URL, {
        headers: { Accept: "application/json" },
      })
      .then((res) => {
        const payload = res.data?.result?.data?.json;
        if (!payload?.gymFacilities && !payload?.swimFacilities) {
          throw new Error("Unexpected response format (possible Cloudflare/CORS block)");
        }
        setData(normalizeData(payload));
        setStatus("READY");
      })
      .catch((err) => {
        console.error("Error fetching capacity data:", err);
        setStatus("ERROR");
      });
  }, []);

  const filtered = useMemo(() => {
    const list = data?.[tab] || [];
    return list.filter((item) => {
      const matchText = item.name
        .toLowerCase()
        .includes(search.trim().toLowerCase());
      const firstChar = item.name.trim().charAt(0).toUpperCase();
      const matchLetter = letter === "ALL" || firstChar === letter;
      const matchInclusive = !inclusiveOnly || item.isInclusive;
      return matchText && matchLetter && matchInclusive;
    });
  }, [data, tab, search, letter, inclusiveOnly]);

  const btnStyle = (active, accent = COLORS.text) => ({
    backgroundColor: active ? COLORS.searchBg : COLORS.black,
    color: active ? accent : COLORS.text,
    border: active ? `1px solid ${accent}` : "1px solid transparent",
    borderRadius: "5px",
    cursor: "pointer",
  });

  return (
    <div
      style={{
        minHeight: "100vh",
        backgroundColor: COLORS.bg,
        color: COLORS.text,
        display: "flex",
        justifyContent: "center",
        padding: "24px 16px",
      }}
    >
      <div style={{ width: "100%", maxWidth: "680px" }}>
        {status === "LOADING" && (
          <div style={{ textAlign: "center", padding: "120px 0", fontSize: "28px" }}>
            Loading...
          </div>
        )}

        {status === "ERROR" && (
          <div style={{ textAlign: "center", padding: "80px 0" }}>
            <p>
              Error fetching capacity data. Direct browser calls to ActiveSG may
              be blocked by CORS or Cloudflare.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{ ...btnStyle(true), padding: "10px 18px", marginTop: "12px" }}
            >
              Retry
            </button>
          </div>
        )}

        {status === "READY" && data && (
          <>
            {/* Gym / Swim Tabs */}
            <div style={{ display: "flex", justifyContent: "center", gap: "8px" }}>
              {["GYM", "SWIM"].map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setTab(t);
                    setLetter("ALL");
                  }}
                  style={{
                    ...btnStyle(tab === t),
                    padding: "10px 20px",
                    fontSize: "16px",
                    textDecoration: tab === t ? "underline" : "none",
                  }}
                >
                  {t === "GYM" ? "Gym" : "Swim"}
                </button>
              ))}
            </div>

            {/* Search & Inclusive Filter */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: "10px",
                margin: "14px 0",
              }}
            >
              <input
                type="text"
                placeholder={tab === "GYM" ? "Search Gym" : "Search Pool"}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{
                  backgroundColor: COLORS.searchBg,
                  color: COLORS.text,
                  border: `1px solid ${COLORS.text}`,
                  borderRadius: "8px",
                  padding: "8px 12px",
                  width: "100%",
                  maxWidth: "400px",
                  fontSize: "14px",
                  textAlign: "center",
                  outline: "none",
                }}
              />

              <button
                type="button"
                onClick={() => setInclusiveOnly((v) => !v)}
                style={{
                  ...btnStyle(inclusiveOnly, COLORS.green),
                  padding: "6px 14px",
                  fontSize: "13px",
                }}
              >
                {inclusiveOnly ? "✓ Inclusive Only" : "Show Inclusive Only"}
              </button>
            </div>

            {/* A–Z Filter Bar */}
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "center",
                gap: "4px",
                marginBottom: "16px",
              }}
            >
              <button
                type="button"
                onClick={() => setLetter("ALL")}
                style={{ ...btnStyle(letter === "ALL"), padding: "5px 8px", fontSize: "12px" }}
              >
                ALL
              </button>
              {ALPHABET.map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => setLetter(letter === l ? "ALL" : l)}
                  style={{
                    ...btnStyle(letter === l, COLORS.yellow),
                    padding: "5px 8px",
                    fontSize: "12px",
                    minWidth: "28px",
                  }}
                >
                  {l}
                </button>
              ))}
            </div>

            {/* Facility List */}
            {filtered.length > 0 ? (
              filtered.map((item, idx) => (
                <div
                  key={`${item.name}-${idx}`}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "10px 4px",
                    borderBottom: "1px solid rgba(255,255,255,0.08)",
                    gap: "12px",
                  }}
                >
                  <span>{item.name}</span>
                  <span
                    style={{
                      fontWeight: 600,
                      color: item.isClosed
                        ? COLORS.text
                        : getCapacityColor(item.capacityPercentage),
                    }}
                  >
                    {item.isClosed ? "Closed" : `${item.capacityPercentage}%`}
                  </span>
                </div>
              ))
            ) : (
              <p style={{ textAlign: "center", margin: "24px 0" }}>
                No matching {tab === "GYM" ? "gym" : "swim"} facilities
              </p>
            )}

            {/* Timestamp & Disclaimer */}
            {data.timestamp && (
              <p style={{ textAlign: "center", fontSize: "14px", marginTop: "20px" }}>
                Updated{" "}
                {new Date(data.timestamp).toLocaleString("en-GB", {
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                  hour12: true,
                })}
              </p>
            )}

            <p
              style={{
                textAlign: "center",
                fontSize: "12px",
                opacity: 0.8,
                marginTop: "12px",
                lineHeight: 1.4,
              }}
            >
              By using this App, I acknowledge the creator assumes no responsibility
              for anything that happens from the use of the app, and I will not hold
              the creator liable for any damages or losses.
            </p>
          </>
        )}
      </div>
    </div>
  );
}
