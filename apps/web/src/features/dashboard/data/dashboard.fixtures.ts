export interface DashboardActivity {
  id: string;
  title: string;
  thumbnail: "dubai" | "mountain" | "astronaut";
  mediaType: "Video" | "Animation";
  duration: string;
  aspectRatio: "16:9";
  status: "Processing" | "Completed" | "Failed" | "Queued";
  progress: number;
}

export const dashboardActivities: DashboardActivity[] = [
  {
    id: "dubai-skyline",
    title: "Dubai Skyline",
    thumbnail: "dubai",
    mediaType: "Video",
    duration: "10s",
    aspectRatio: "16:9",
    status: "Processing",
    progress: 65,
  },
  {
    id: "product-ad",
    title: "Product Ad",
    thumbnail: "dubai",
    mediaType: "Video",
    duration: "6s",
    aspectRatio: "16:9",
    status: "Completed",
    progress: 100,
  },
  {
    id: "mountain-concept",
    title: "Mountain Concept",
    thumbnail: "mountain",
    mediaType: "Video",
    duration: "8s",
    aspectRatio: "16:9",
    status: "Failed",
    progress: 42,
  },
  {
    id: "astronaut-animation",
    title: "Astronaut Animation",
    thumbnail: "astronaut",
    mediaType: "Animation",
    duration: "12s",
    aspectRatio: "16:9",
    status: "Queued",
    progress: 0,
  },
];
