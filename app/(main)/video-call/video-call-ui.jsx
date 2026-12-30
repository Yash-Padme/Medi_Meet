"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { Button } from "@/components/ui/button";
import {
  Loader2,
  Video,
  VideoOff,
  Mic,
  MicOff,
  PhoneOff,
  User,
  FileText,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { PrescriptionForm } from "@/components/prescription-form";

export default function VideoCall({
  sessionId,
  token,
  appointmentId,
  canWritePrescription = false,
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [scriptLoaded, setScriptLoaded] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [isPublisherReady, setIsPublisherReady] = useState(false);
  const [isVideoEnabled, setIsVideoEnabled] = useState(true);
  const [isAudioEnabled, setIsAudioEnabled] = useState(true);
  const [showPrescription, setShowPrescription] = useState(false);

  const sessionRef = useRef(null);
  const publisherRef = useRef(null);
  const initializedRef = useRef(false);
  const isSessionConnectedRef = useRef(false);
  const isPublishingRef = useRef(false);
  const isPublishedRef = useRef(false);

  const router = useRouter();

  const appId = process.env.NEXT_PUBLIC_VONAGE_APPLICATION_ID;

  // Handle script load
  const handleScriptLoad = () => {
    setScriptLoaded(true);
    if (!window.OT) {
      toast.error("Failed to load Vonage Video API");
      setIsLoading(false);
    }
  };

  // Handle client-side navigation where the Vonage script is already loaded
  useEffect(() => {
    if (typeof window !== "undefined" && window.OT) {
      setScriptLoaded(true);
    }
  }, []);

  // Initialize video session once the script is loaded and containers are mounted
  useEffect(() => {
    if (!scriptLoaded || !window.OT || initializedRef.current) {
      return;
    }

    if (!appId || !sessionId || !token) {
      toast.error("Missing required video call parameters");
      router.push("/appointments");
      return;
    }

    initializedRef.current = true;

    const cleanup = () => {
      if (publisherRef.current) {
        publisherRef.current.destroy();
        publisherRef.current = null;
      }
      if (sessionRef.current) {
        sessionRef.current.disconnect();
        sessionRef.current = null;
      }
      initializedRef.current = false;
      isSessionConnectedRef.current = false;
      isPublishingRef.current = false;
      isPublishedRef.current = false;
    };

    try {
      // Initialize the session
      sessionRef.current = window.OT.initSession(appId, sessionId);

      const publishStream = () => {
        if (
          !isSessionConnectedRef.current ||
          !publisherRef.current ||
          isPublishingRef.current ||
          isPublishedRef.current
        ) {
          return;
        }

        isPublishingRef.current = true;
        sessionRef.current.publish(publisherRef.current, (error) => {
          isPublishingRef.current = false;
          if (error) {
            console.error("Error publishing stream:", error);
            toast.error("Error publishing your stream");
            return;
          }

          isPublishedRef.current = true;
        });
      };

      // Subscribe to new streams
      sessionRef.current.on("streamCreated", (event) => {
        sessionRef.current?.subscribe(
          event.stream,
          "subscriber",
          {
            insertMode: "append",
            width: "100%",
            height: "100%",
          },
          (error) => {
            if (error) {
              console.error("Error subscribing to stream:", error);
              toast.error("Error connecting to other participant's stream");
            }
          }
        );
      });

      // Handle session events
      sessionRef.current.on("sessionConnected", () => {
        isSessionConnectedRef.current = true;
        setIsConnected(true);
        setIsLoading(false);

        if (publisherRef.current) {
          publishStream();
          return;
        }

        publisherRef.current = window.OT.initPublisher(
          "publisher",
          {
            insertMode: "replace",
            width: "100%",
            height: "100%",
            publishAudio: isAudioEnabled,
            publishVideo: isVideoEnabled,
          },
          (error) => {
            if (error) {
              console.error("Publisher error:", error);
              toast.error("Error initializing your camera and microphone");
              publisherRef.current = null;
              setIsPublisherReady(false);
            } else {
              setIsPublisherReady(true);
              publishStream();
            }
          }
        );
      });

      sessionRef.current.on("sessionDisconnected", () => {
        isSessionConnectedRef.current = false;
        isPublishingRef.current = false;
        isPublishedRef.current = false;
        setIsConnected(false);
        setIsPublisherReady(false);
      });

      // Connect to the session
      sessionRef.current.connect(token, (error) => {
        if (error) {
          console.error("Error connecting to video session:", error);
          toast.error("Error connecting to video session");
          setIsLoading(false);
        } else {
          publishStream();
        }
      });
    } catch (error) {
      console.error("Failed to initialize video call:", error);
      toast.error("Failed to initialize video call");
      setIsLoading(false);
    }

    return cleanup;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scriptLoaded, appId, sessionId, token, router]);

  // Toggle video
  const toggleVideo = () => {
    if (publisherRef.current) {
      publisherRef.current.publishVideo(!isVideoEnabled);
      setIsVideoEnabled((prev) => !prev);
    }
  };

  // Toggle audio
  const toggleAudio = () => {
    if (publisherRef.current) {
      publisherRef.current.publishAudio(!isAudioEnabled);
      setIsAudioEnabled((prev) => !prev);
    }
  };

  // End call
  const endCall = () => {
    // Properly destroy publisher
    if (publisherRef.current) {
      publisherRef.current.destroy();
      publisherRef.current = null;
    }

    // Disconnect session
    if (sessionRef.current) {
      sessionRef.current.disconnect();
      sessionRef.current = null;
    }

    setIsPublisherReady(false);
    router.push("/appointments");
  };

  if (!sessionId || !token || !appId) {
    return (
      <div className="container mx-auto px-4 py-12 text-center">
        <h1 className="text-3xl font-bold text-white mb-4">
          Invalid Video Call
        </h1>
        <p className="text-muted-foreground mb-6">
          Missing required parameters for the video call.
        </p>
        <Button
          onClick={() => router.push("/appointments")}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          Back to Appointments
        </Button>
      </div>
    );
  }

  return (
    <>
      <Script
        src="https://unpkg.com/@vonage/client-sdk-video@latest/dist/js/opentok.js"
        onLoad={handleScriptLoad}
        onError={() => {
          toast.error("Failed to load video call script");
          setIsLoading(false);
        }}
      />

      <div className="container mx-auto px-4 py-8">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-white mb-2">
            Video Consultation
          </h1>
          <p className="text-muted-foreground">
            {isConnected
              ? "Connected"
              : isLoading
              ? "Connecting..."
              : "Connection failed"}
          </p>
        </div>

        {isLoading && !scriptLoaded ? (
          <div className="flex flex-col items-center justify-center py-12">
            <Loader2 className="h-12 w-12 text-emerald-400 animate-spin mb-4" />
            <p className="text-white text-lg">
              Loading video call components...
            </p>
          </div>
        ) : (
          <div
            className={
              canWritePrescription && showPrescription
                ? "grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
                : "space-y-6"
            }
          >
            <div
              className={
                canWritePrescription && showPrescription
                  ? "lg:col-span-2 space-y-6"
                  : "space-y-6"
              }
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Publisher (Your video) */}
                <div className="border border-emerald-900/20 rounded-lg overflow-hidden">
                  <div className="bg-emerald-900/10 px-3 py-2 text-emerald-400 text-sm font-medium">
                    You
                  </div>
                  <div
                    id="publisher"
                    className="w-full h-[300px] md:h-[400px] bg-muted/30"
                  >
                    {!scriptLoaded && (
                      <div className="flex items-center justify-center h-full">
                        <div className="bg-muted/20 rounded-full p-8">
                          <User className="h-12 w-12 text-emerald-400" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Subscriber (Other person's video) */}
                <div className="border border-emerald-900/20 rounded-lg overflow-hidden">
                  <div className="bg-emerald-900/10 px-3 py-2 text-emerald-400 text-sm font-medium">
                    Other Participant
                  </div>
                  <div
                    id="subscriber"
                    className="w-full h-[300px] md:h-[400px] bg-muted/30"
                  >
                    {(!isConnected || !scriptLoaded) && (
                      <div className="flex items-center justify-center h-full">
                        <div className="bg-muted/20 rounded-full p-8">
                          <User className="h-12 w-12 text-emerald-400" />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Video controls */}
              <div className="flex justify-center items-center flex-wrap gap-4">
                <Button
                  variant="outline"
                  size="lg"
                  onClick={toggleVideo}
                  className={`rounded-full p-4 h-14 w-14 ${
                    isVideoEnabled
                      ? "border-emerald-900/30"
                      : "bg-red-900/20 border-red-900/30 text-red-400"
                  }`}
                  disabled={!isPublisherReady}
                >
                  {isVideoEnabled ? <Video /> : <VideoOff />}
                </Button>

                <Button
                  variant="outline"
                  size="lg"
                  onClick={toggleAudio}
                  className={`rounded-full p-4 h-14 w-14 ${
                    isAudioEnabled
                      ? "border-emerald-900/30"
                      : "bg-red-900/20 border-red-900/30 text-red-400"
                  }`}
                  disabled={!isPublisherReady}
                >
                  {isAudioEnabled ? <Mic /> : <MicOff />}
                </Button>

                {canWritePrescription && appointmentId && (
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => setShowPrescription((prev) => !prev)}
                    className={`rounded-full px-5 h-14 ${
                      showPrescription
                        ? "bg-emerald-900/30 border-emerald-600 text-emerald-300"
                        : "border-emerald-900/30"
                    }`}
                  >
                    <FileText className="h-5 w-5 mr-2" />
                    Prescription
                  </Button>
                )}

                <Button
                  variant="destructive"
                  size="lg"
                  onClick={endCall}
                  className="rounded-full p-4 h-14 w-14 bg-red-600 hover:bg-red-700"
                >
                  <PhoneOff />
                </Button>
              </div>

              <div className="text-center">
                <p className="text-muted-foreground text-sm">
                  {isVideoEnabled ? "Camera on" : "Camera off"} •
                  {isAudioEnabled ? " Microphone on" : " Microphone off"}
                </p>
                <p className="text-muted-foreground text-sm mt-1">
                  When you're finished with your consultation, click the red
                  button to end the call
                </p>
              </div>
            </div>

            {/* Doctor Prescription Side Panel */}
            {canWritePrescription && appointmentId && showPrescription && (
              <div className="lg:col-span-1 border border-emerald-900/30 rounded-lg bg-card p-4 max-h-[80vh] overflow-y-auto">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-base font-semibold text-foreground flex items-center gap-2">
                    <FileText className="h-4 w-4 text-emerald-400" />
                    Write Prescription
                  </h2>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPrescription(false)}
                    className="h-7 w-7 p-0"
                    aria-label="Close prescription panel"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
                <PrescriptionForm appointmentId={appointmentId} compact />
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
