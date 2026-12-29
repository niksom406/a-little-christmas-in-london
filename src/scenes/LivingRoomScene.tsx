"use client";

import { useEffect } from "react";
import { Fireplace } from "@/features/fireplace/Fireplace";
import { usePhotos } from "@/features/photos/photo-store";
import type { Quality } from "@/lib/device";
import { useExperience } from "@/store/experience-store";
import { useStage } from "@/store/stage-store";
import { CameraRig } from "@/worlds/ChristmasHome/CameraRig";
import { House } from "@/worlds/ChristmasHome/House";
import { HomeTree } from "@/worlds/ChristmasHome/HomeTree";
import { adoptOldTree, useHome } from "@/worlds/ChristmasHome/home-store";
import { Lighting } from "@/worlds/ChristmasHome/Lighting";
import { FIRE } from "@/worlds/ChristmasHome/plan";
import { Signs } from "@/worlds/ChristmasHome/Signs";
import { FrontDoor, HiddenStar, Presents, Shades, SnowGlobe, TableThings, WindowPane } from "@/worlds/ChristmasHome/Things";

/** The Christmas living room: the middle of the whole journey. Its parts are in `worlds/ChristmasHome`, its plan in `plan.ts` there. */
export function LivingRoomScene({ quality }: { quality: Quality }) {
  useEffect(() => {
    useHome.setState({ place: "hub", leaving: null });
    useStage.getState().setShot(null);
    adoptOldTree();
    void usePhotos.getState().load();
    return () => {
      useStage.getState().setShot(null);
      useExperience.getState().setPrompt(null);
      document.body.style.cursor = "auto";
    };
  }, []);
  return (
    <>
      <color attach="background" args={["#0a0f22"]} />
      <CameraRig />
      <Lighting quality={quality} />
      <House quality={quality} />
      <group position={[FIRE.x, 0, FIRE.z]} rotation={[0, FIRE.turn, 0]}>
        <Fireplace quality={quality} />
      </group>
      <HomeTree quality={quality} />
      <SnowGlobe />
      <TableThings />
      <Shades />
      <Presents />
      <WindowPane />
      <FrontDoor quality={quality} />
      <HiddenStar />
      <Signs />
    </>
  );
}
