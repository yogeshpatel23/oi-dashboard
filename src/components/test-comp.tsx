"use client";

import { useEffect } from "react";

const TestComp = () => {
  useEffect(() => {
    console.log("first");

    return () => {
      console.log("i am out");
    };
  }, []);

  return <div>TestComp</div>;
};

export default TestComp;
