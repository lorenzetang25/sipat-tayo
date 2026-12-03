import React from "react";

export function SiteBrand() {
  return <div className="logo" aria-label="SIPAT TAYO">
    <span className="brand-mark" aria-hidden="true">ST</span><span className="brand-word">SIPAT <b>TAYO</b></span>
  </div>;
}

export function MenuToggle(props) {
  return <button className="nav-toggle" type="button" {...props}>
    <span aria-hidden="true">&#9776;</span> Menu
  </button>;
}
