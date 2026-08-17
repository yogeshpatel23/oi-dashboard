"use client";
import { Button } from "@/components/ui/button";
import React from "react";

const TestPage = () => {
  const handleclick = () => {
    console.log("clicked");
    window.open('http://google.com?q="bikini girl"', "_self");
  };
  return (
    <div>
      <div>
        <Button onClick={handleclick}>Clilc me</Button>
      </div>
    </div>
  );
};

export default TestPage;
