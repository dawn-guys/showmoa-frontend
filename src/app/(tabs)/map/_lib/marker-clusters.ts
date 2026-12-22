import Supercluster from "supercluster";
import type { TheatreMapResponse } from "@/app/(tabs)/map/_types";

/**
 * 공연장 마커 묶기(클러스터링).
 *
 * 대학로는 공연장이 밀집해 처음 들어오는 줌 17에서도 한 화면에 마커가 80개 넘게
 * 겹친다. 화면에서 가까운 마커를 하나로 묶어 개수만 보여주고, 누르면 그 묶음이
 * 풀리는 줌으로 확대한다(docs/spec/map.md 5번).
 *
 * - 선택한 공연장(바텀 시트에 보이는 곳)은 묶지 않는다. 말풍선과 함께 항상 보여야 한다.
 * - 지도의 최대 줌에서는 묶지 않는다. 그래도 겹치는 공연장(좌표가 같은 곳 등)은
 *   옆으로 나란히 벌려 각각 누를 수 있게 한다.
 * - 좌표가 같은 공연장은 다른 줌에서도 벌린다. 하나가 선택돼 따로 그려지면 나머지가
 *   선택한 핀 밑에 가려지기 때문이다.
 */

/**
 * 이 거리(화면 px) 안의 마커를 묶는다. 실제 공연장 데이터로 44~120을 재서
 * 정했다(docs/phase3-todo.md 지도 마커 클러스터링). 60에서는 2~3개짜리 작은
 * 묶음이 많아 잘게 쪼개져 보였다. 80은 묶음이 줄면서 서로 닿는 마커도 더 줄고,
 * 120부터는 묶음 원이 커져 다시 겹친다.
 */
export const CLUSTER_RADIUS = 80;

/**
 * 네이버 지도의 줌 0은 세계를 256px 한 장으로 그린다. supercluster의 기본값(512)을
 * 그대로 두면 반경이 화면 px의 절반으로 계산된다.
 */
const TILE_SIZE = 256;

/** 겹친 공연장을 벌릴 간격(화면 px). 선택한 핀(44px)이 들어가는 폭이다. */
const SPREAD_STEP = 44;

/** 최대 줌이 아닐 때는 이 거리(화면 px)보다 가까운, 사실상 같은 자리의 핀만 벌린다. */
const SAME_SPOT = 1;

interface TheatreProps {
  theatre: TheatreMapResponse;
}

interface ClusterProps {
  /**
   * 묶음 안 공연장 id 중 가장 작은 값. 마커 key로 쓴다. supercluster의 cluster_id는
   * 목록을 새로 받을 때마다 바뀌어, 그대로 쓰면 지도를 조금만 움직여도 묶음 마커를
   * 전부 새로 만든다.
   */
  minId: number;
}

/** 지도 범위와 줌. bbox는 [서쪽 경도, 남쪽 위도, 동쪽 경도, 북쪽 위도]. */
export interface MapViewState {
  bbox: [number, number, number, number];
  zoom: number;
}

/** 지도에 그릴 마커 하나. key가 같으면 같은 마커를 고쳐 쓴다. */
export type MapMarkerItem =
  | {
      kind: "cluster";
      key: string;
      lat: number;
      lng: number;
      count: number;
      /** 누르면 이동할 줌. 이 줌에서 묶음이 처음으로 나뉜다. */
      expansionZoom: number;
    }
  | {
      kind: "theatre";
      key: string;
      theatre: TheatreMapResponse;
      selected: boolean;
      /** 겹친 공연장을 벌릴 때 원래 위치에서 옮길 거리(화면 px). */
      offset: { x: number; y: number };
    };

export interface TheatreClusters {
  getItems: (view: MapViewState) => MapMarkerItem[];
}

/**
 * 공연장 목록으로 묶음 계산기를 만든다. 목록·선택·최대 줌이 바뀔 때만 다시 만들고,
 * 지도를 움직일 때는 getItems만 부른다.
 *
 * @param mapMaxZoom 지도의 최대 줌. 이 줌에서는 묶지 않는다.
 */
export function createTheatreClusters(
  theatres: readonly TheatreMapResponse[],
  selectedId: number | null,
  mapMaxZoom: number,
): TheatreClusters {
  const selected = theatres.find((theatre) => theatre.id === selectedId);
  const others = theatres.filter((theatre) => theatre.id !== selectedId);

  const index = new Supercluster<TheatreProps, ClusterProps>({
    radius: CLUSTER_RADIUS,
    extent: TILE_SIZE,
    // 이 줌까지 묶는다. 최대 줌에서는 모든 공연장을 따로 그린다.
    maxZoom: mapMaxZoom - 1,
    map: (props) => ({ minId: props.theatre.id }),
    reduce: (accumulated, props) => {
      accumulated.minId = Math.min(accumulated.minId, props.minId);
    },
  });
  index.load(
    others.map((theatre) => ({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [theatre.longitude, theatre.latitude],
      },
      properties: { theatre },
    })),
  );

  const theatreItem = (theatre: TheatreMapResponse): MapMarkerItem => ({
    kind: "theatre",
    key: `t${theatre.id}`,
    theatre,
    selected: theatre.id === selectedId,
    offset: { x: 0, y: 0 },
  });

  return {
    getItems: ({ bbox, zoom }) => {
      const level = Math.min(Math.floor(zoom), mapMaxZoom);
      const items: MapMarkerItem[] = [];

      for (const feature of index.getClusters(bbox, level)) {
        const [lng, lat] = feature.geometry.coordinates;
        const props = feature.properties;
        if ("cluster" in props && props.cluster) {
          items.push({
            kind: "cluster",
            key: `c${props.minId}`,
            lat,
            lng,
            count: props.point_count,
            expansionZoom: Math.min(
              index.getClusterExpansionZoom(props.cluster_id),
              mapMaxZoom,
            ),
          });
        } else {
          items.push(theatreItem((props as TheatreProps).theatre));
        }
      }

      // 선택한 공연장은 묶지 않고 따로 그린다.
      if (selected) items.push(theatreItem(selected));

      spreadOverlapping(
        items,
        level,
        level >= mapMaxZoom ? SPREAD_STEP : SAME_SPOT,
      );
      return items;
    },
  };
}

/** 위경도를 줌 z의 화면 px 좌표로 바꾼다(웹 메르카토르, 256px 타일). */
function toPixel(lat: number, lng: number, zoom: number) {
  const scale = TILE_SIZE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * scale,
  };
}

/**
 * 서로 minDistance(화면 px)보다 가까운 공연장 핀을 가로로 나란히 벌린다. 좌표가
 * 같은 공연장은 더 확대해도 떨어지지 않아, 벌리지 않으면 아래 핀을 누를 수 없다.
 *
 * 묶이지 않고 남은 핀만 비교하므로 한 화면에 수십 개를 넘지 않아 모든 쌍을 비교한다.
 */
function spreadOverlapping(
  items: MapMarkerItem[],
  zoom: number,
  minDistance: number,
) {
  const pins = items.filter((item) => item.kind === "theatre");
  const points = pins.map((pin) =>
    toPixel(pin.theatre.latitude, pin.theatre.longitude, zoom),
  );

  // 가까운 핀끼리 같은 무리로 묶는다(이어진 것끼리 한 무리).
  const group = pins.map((_, i) => i);
  const root = (i: number): number =>
    group[i] === i ? i : (group[i] = root(group[i]));
  for (let i = 0; i < pins.length; i += 1) {
    for (let j = i + 1; j < pins.length; j += 1) {
      const dx = points[i].x - points[j].x;
      const dy = points[i].y - points[j].y;
      if (Math.hypot(dx, dy) < minDistance) group[root(j)] = root(i);
    }
  }

  const members = new Map<number, number[]>();
  pins.forEach((_, i) => {
    const key = root(i);
    members.set(key, [...(members.get(key) ?? []), i]);
  });

  for (const indexes of members.values()) {
    if (indexes.length < 2) continue;
    // 순서가 지도를 움직일 때마다 바뀌지 않도록 서쪽부터, 같으면 id 순으로 놓는다.
    indexes.sort(
      (a, b) =>
        points[a].x - points[b].x || pins[a].theatre.id - pins[b].theatre.id,
    );
    const centerX =
      indexes.reduce((sum, i) => sum + points[i].x, 0) / indexes.length;
    const centerY =
      indexes.reduce((sum, i) => sum + points[i].y, 0) / indexes.length;
    indexes.forEach((i, order) => {
      const targetX =
        centerX + (order - (indexes.length - 1) / 2) * SPREAD_STEP;
      pins[i].offset = { x: targetX - points[i].x, y: centerY - points[i].y };
    });
  }
}
