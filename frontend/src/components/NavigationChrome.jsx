import React from "react";

import emblem from "../assets/sipat-tayo-emblem.png";

export function SiteBrand() {
  return <div className="logo" aria-label="SIPAT TAYO">
    <img className="brand-mark" src={emblem} alt="" width="36" height="36" /><span className="brand-word">SIPAT <b>TAYO</b></span>
  </div>;
}

export function MenuToggle(props) {
  return <button className="nav-toggle" type="button" {...props}>
    <span aria-hidden="true">&#9776;</span> Menu
  </button>;
}
