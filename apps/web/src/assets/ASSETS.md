# MediaForge Web Assets

The dashboard's cinematic stills are owner-supplied, AI-generated images created with ChatGPT image
generation. The Dubai demonstration video is a separate owner-supplied local MP4 derived from the
Dubai skyline image; it is not a dynamically generated AI video and has no audio track. These assets
are stored locally and imported by the web application; no external media service is requested at
runtime.

| File                 | Dimensions     | Size            | Format / media details                                  | Dashboard use                                                          |
| -------------------- | -------------- | --------------- | ------------------------------------------------------- | ---------------------------------------------------------------------- |
| `dubai-skyline.webp` | 1672 × 941 px  | 323,176 bytes   | WebP                                                    | Main video poster and sample activity thumbnail                        |
| `dubai-skyline.mp4`  | 1280 × 720 px  | 5,999,797 bytes | MP4, H.264, 30 FPS, 10 seconds, silent (no audio track) | Local dashboard demonstration video; uses the WebP above as its poster |
| `mountain.webp`      | 1448 × 1086 px | 315,536 bytes   | WebP                                                    | Secondary mountain image preview                                       |
| `astronaut.webp`     | 1448 × 1086 px | 281,366 bytes   | WebP                                                    | Static animation concept preview                                       |

The video source is an owner-supplied local cinematic video derived from the AI-generated Dubai
skyline image. Its playback demonstrates local media preview only; AI video generation is not
implemented.

Keep application-owned visual assets in this directory and import them from source modules rather
than linking to remote image URLs. When replacing an asset, preserve its filename when it serves
the same visual role, verify the replacement's actual dimensions and size, and update this inventory
and affected image descriptions. Keep the WebP poster available with its video. Do not infer
ownership or licensing terms from an image's origin.
