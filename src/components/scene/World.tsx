"use client";

import { useFrame } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useRef } from "react";
import { useStore } from "@/lib/store";
import CameraRig from "./CameraRig";
import DataBlocks from "./DataBlocks";
import IntroCore from "./IntroCore";
import Island from "./Island";
import Player from "./Player";
import Sky from "./Sky";
import Statue from "./Statue";
import WorldInput from "./WorldInput";
import AchievementArena from "./zones/AchievementArena";
import CodingArena from "./zones/CodingArena";
import ContactPortal from "./zones/ContactPortal";
import EducationSpace from "./zones/EducationSpace";
import ExperienceTowers from "./zones/ExperienceTowers";
import ProjectLab from "./zones/ProjectLab";
import SkillsNebula from "./zones/SkillsNebula";

function FirstFrame() {
  const frames = useRef(0);
  const markLoaded = useStore((s) => s.markLoaded);
  useFrame(() => {
    if (frames.current > 3) return;
    frames.current++;
    if (frames.current === 3) markLoaded("scene");
  });
  return null;
}

export default function World() {
  const quality = useStore((s) => s.quality);
  return (
    <>
      <fogExp2 attach="fog" args={["#07050e", 0.0095]} />
      <ambientLight intensity={0.35} color="#7a68b0" />
      <hemisphereLight args={["#5b43a8", "#05040a", 0.7]} />
      <directionalLight position={[14, 24, 10]} intensity={1.3} color="#d9c8ff" />
      <directionalLight position={[-18, 10, -14]} intensity={0.6} color="#4cc9f0" />

      <Sky />
      <IntroCore />
      <Island />
      <Statue />

      <ExperienceTowers />
      <ProjectLab />
      <SkillsNebula />
      <AchievementArena />
      <CodingArena />
      <EducationSpace />
      <ContactPortal />

      <DataBlocks />
      <Player />
      <CameraRig />
      <WorldInput />
      <FirstFrame />

      {quality === "high" && (
        <EffectComposer multisampling={4}>
          <Bloom mipmapBlur intensity={0.85} luminanceThreshold={0.62} luminanceSmoothing={0.25} radius={0.72} />
          <Vignette offset={0.28} darkness={0.72} />
        </EffectComposer>
      )}
    </>
  );
}
