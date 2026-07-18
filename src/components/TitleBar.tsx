import React from "react";

const { ipcRenderer } = window.require("electron");

export default function TitleBar() {

  return (
    <div
      className="
        h-12
        flex
        items-center
        justify-between
        px-5
        bg-[#090909]
        border-b
        border-[#222]
        select-none
      "
      style={{
        WebkitAppRegion: "drag",
      } as React.CSSProperties}
    >

      <div className="
        text-[#C5A059]
        tracking-[0.3em]
        text-sm
        font-semibold
      ">
        LUMEN
      </div>


      <div
        className="flex gap-2"
        style={{
          WebkitAppRegion: "no-drag",
        } as React.CSSProperties}
      >

        <button
          onClick={() => ipcRenderer.send("window-minimize")}
          className="
            w-10
            h-8
            text-gray-400
            hover:bg-white/10
          "
        >
          —
        </button>


        <button
          onClick={() => ipcRenderer.send("window-maximize")}
          className="
            w-10
            h-8
            text-gray-400
            hover:bg-white/10
          "
        >
          □
        </button>


        <button
          onClick={() => ipcRenderer.send("window-close")}
          className="
            w-10
            h-8
            text-gray-400
            hover:bg-red-500/30
          "
        >
          ✕
        </button>

      </div>

    </div>
  );
}