import type { JSX } from "@solidjs/web";
import { createMemo, Errored, Loading, Show } from "solid-js";
import type { TopTracksResponse } from "~/types/lastfm";

interface NowPlayingData {
  isPlaying: boolean;
  title?: string;
  artist?: string;
  album?: string;
  albumImage?: string;
  songUrl?: string;
  error?: string;
}

const TrackCard = (props: NowPlayingData & { nowPlaying: string }) => {
  return (
    <div class="flex items-center mt-4 mb-6">
      <Show when={props.albumImage}>
        {(albumImage) => (
          <div class="relative isolate mr-4 flex-shrink-0">
            <Show when={props.isPlaying}>
              <img
                src={albumImage()}
                alt=""
                aria-hidden="true"
                class="absolute inset-0 -z-10 w-24 h-24 scale-125 blur-xl opacity-80 shadow-none!"
              />
            </Show>
            <a href={props.songUrl} target="_blank" rel="noopener noreferrer">
              <img
                src={albumImage()}
                alt={`${props.title ?? ""} by ${props.artist ?? ""}`}
                class="rounded-md w-24 h-24"
              />
            </a>
          </div>
        )}
      </Show>
      <div class="flex flex-col">
        <div class="flex items-center">
          <Show
            when={props.isPlaying}
            fallback={<div class="w-2 h-2 rounded-full mr-2 animate-pulse bg-red-400" />}
          >
            <div class="flex items-end gap-0.5 h-3 mr-2" aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <span
                  class="eq-bar w-0.5 h-full rounded-full bg-green-500"
                  style={{
                    "animation-delay": `${i * -0.35}s`,
                    "animation-duration": `${800 + i * 130}ms`,
                  }}
                />
              ))}
            </div>
          </Show>
          <span class="text-xs uppercase tracking-wider text-gray-500 dark:text-gray-400 text-ellipsis overflow-hidden whitespace-nowrap max-w-40 sm:max-w-none">
            {props.nowPlaying}
          </span>
        </div>
        <a
          href={props.songUrl}
          target="_blank"
          rel="noopener noreferrer"
          class="text-lg font-medium text-gray-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 truncate max-w-xs"
        >
          {props.title}
        </a>
        <p class="text-gray-600 dark:text-gray-300">{props.artist}</p>
        <Show when={props.album}>
          {(album) => <p class="text-gray-500 dark:text-gray-400 text-sm">{album()}</p>}
        </Show>
      </div>
    </div>
  );
};

const NowPlayingSkeleton = () => (
  <div class="flex items-center mt-4 mb-6">
    <div class="mr-4 flex-shrink-0">
      <div class="rounded-md w-24 h-24 bg-gray-200 dark:bg-gray-700 animate-pulse" />
    </div>
    <div class="flex flex-col space-y-2">
      <div class="flex items-center">
        <div class="w-2 h-2 bg-gray-300 dark:bg-gray-600 rounded-full mr-2" />
        <div class="h-3 w-20 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      </div>
      <div class="h-5 w-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      <div class="h-4 w-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
      <div class="h-3 w-28 bg-gray-200 dark:bg-gray-700 rounded animate-pulse" />
    </div>
  </div>
);

async function fetchNowPlaying(): Promise<NowPlayingData> {
  try {
    const response = await fetch("/api/now-playing");
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    return (await response.json()) as NowPlayingData;
  } catch (error) {
    console.error("Failed to fetch now playing data:", error);
    return { isPlaying: false, error: "Failed to fetch data" };
  }
}

async function fetchTopTracks(): Promise<TopTracksResponse["tracks"]> {
  try {
    const response = await fetch("/api/top-tracks");
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = (await response.json()) as TopTracksResponse;
    return data.tracks;
  } catch (error) {
    console.error("Failed to fetch top tracks data:", error);
    return [];
  }
}

export default function NowPlaying(): JSX.Element {
  const nowPlayingData = createMemo(fetchNowPlaying);
  const topTracksData = createMemo(fetchTopTracks);
  const randomTopTrack = createMemo(() => {
    const tracks = topTracksData();
    if (tracks.length === 0) return null;
    return tracks[Math.floor(Math.random() * tracks.length)] ?? null;
  });

  return (
    <Errored fallback={() => null}>
      <Loading fallback={<NowPlayingSkeleton />}>
        <Show
          when={nowPlayingData().isPlaying}
          fallback={
            <Show when={randomTopTrack()}>
              {(track) => (
                <TrackCard
                  isPlaying={false}
                  nowPlaying="Not playing anything right now, but if I was it would be:"
                  title={track().title}
                  artist={track().artist}
                  album={`#${track().rank} in the past month`}
                  albumImage={track().albumImage}
                  songUrl={track().songUrl}
                />
              )}
            </Show>
          }
        >
          <TrackCard
            isPlaying={nowPlayingData().isPlaying}
            nowPlaying="Now playing:"
            title={nowPlayingData().title}
            artist={nowPlayingData().artist}
            album={nowPlayingData().album}
            albumImage={nowPlayingData().albumImage}
            songUrl={nowPlayingData().songUrl}
          />
        </Show>
      </Loading>
    </Errored>
  );
}
