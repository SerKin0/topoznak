(function () {
  "use strict";

  const GRID = 220;
  const PAD = 14;
  const TOLERANCE = 7.5;
  const MIN_ALPHA = 26;
  const shapeCache = new Map();
  const imageCache = new Map();

  function shapePath(symbol) {
    return symbol.target.replace("/symbols/", "/shapes/");
  }

  function loadImage(src) {
    if (imageCache.has(src)) return imageCache.get(src);

    const promise = new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = () => reject(new Error(`Не удалось загрузить эталон: ${src}`));
      image.src = src;
    });
    imageCache.set(src, promise);
    return promise;
  }

  function alphaBounds(data, width, height, threshold) {
    let left = width;
    let top = height;
    let right = 0;
    let bottom = 0;
    let count = 0;

    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) {
        if (data[(y * width + x) * 4 + 3] <= threshold) continue;
        count += 1;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }

    if (!count) return null;
    return { left, top, right: right + 1, bottom: bottom + 1, count };
  }

  function normalizeSource(source, bounds, threshold) {
    const sourceWidth = bounds.right - bounds.left;
    const sourceHeight = bounds.bottom - bounds.top;
    const width = GRID - PAD * 2;
    const height = GRID - PAD * 2;
    const canvas = document.createElement("canvas");
    canvas.width = GRID;
    canvas.height = GRID;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      source,
      bounds.left,
      bounds.top,
      sourceWidth,
      sourceHeight,
      PAD,
      PAD,
      width,
      height,
    );

    const data = context.getImageData(0, 0, GRID, GRID).data;
    const mask = new Uint8Array(GRID * GRID);
    let ink = 0;
    for (let index = 0; index < mask.length; index += 1) {
      if (data[index * 4 + 3] > threshold) {
        mask[index] = 1;
        ink += 1;
      }
    }

    return {
      mask,
      ink,
      aspect: sourceWidth / sourceHeight,
    };
  }

  function distanceField(mask) {
    const size = GRID * GRID;
    const dist = new Float32Array(size);
    const far = 9999;
    const diagonal = Math.SQRT2;

    for (let index = 0; index < size; index += 1) {
      dist[index] = mask[index] ? 0 : far;
    }

    for (let y = 0; y < GRID; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        const index = y * GRID + x;
        if (dist[index] === 0) continue;
        let value = dist[index];
        if (x > 0) value = Math.min(value, dist[index - 1] + 1);
        if (y > 0) value = Math.min(value, dist[index - GRID] + 1);
        if (x > 0 && y > 0) value = Math.min(value, dist[index - GRID - 1] + diagonal);
        if (x < GRID - 1 && y > 0) value = Math.min(value, dist[index - GRID + 1] + diagonal);
        dist[index] = value;
      }
    }

    for (let y = GRID - 1; y >= 0; y -= 1) {
      for (let x = GRID - 1; x >= 0; x -= 1) {
        const index = y * GRID + x;
        if (dist[index] === 0) continue;
        let value = dist[index];
        if (x < GRID - 1) value = Math.min(value, dist[index + 1] + 1);
        if (y < GRID - 1) value = Math.min(value, dist[index + GRID] + 1);
        if (x < GRID - 1 && y < GRID - 1) value = Math.min(value, dist[index + GRID + 1] + diagonal);
        if (x > 0 && y < GRID - 1) value = Math.min(value, dist[index + GRID - 1] + diagonal);
        dist[index] = value;
      }
    }

    return dist;
  }

  function maskBounds(mask) {
    let left = GRID;
    let top = GRID;
    let right = 0;
    let bottom = 0;
    let count = 0;

    for (let y = 0; y < GRID; y += 1) {
      for (let x = 0; x < GRID; x += 1) {
        if (!mask[y * GRID + x]) continue;
        count += 1;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }

    if (!count) return null;
    return { left, top, right: right + 1, bottom: bottom + 1, count };
  }

  function maskToCanvas(mask) {
    const canvas = document.createElement("canvas");
    canvas.width = GRID;
    canvas.height = GRID;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const image = context.createImageData(GRID, GRID);
    for (let index = 0; index < mask.length; index += 1) {
      if (!mask[index]) continue;
      image.data[index * 4] = 179;
      image.data[index * 4 + 1] = 38;
      image.data[index * 4 + 2] = 30;
      image.data[index * 4 + 3] = 255;
    }
    context.putImageData(image, 0, 0);
    return canvas;
  }

  function normalizeSkeleton(skeleton) {
    const expanded = dilateMask(skeleton, 1);
    const bounds = maskBounds(expanded);
    if (!bounds) {
      return { mask: new Uint8Array(GRID * GRID), aspect: 1, ink: 0 };
    }

    const source = maskToCanvas(expanded);
    const canvas = document.createElement("canvas");
    canvas.width = GRID;
    canvas.height = GRID;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      source,
      bounds.left,
      bounds.top,
      bounds.right - bounds.left,
      bounds.bottom - bounds.top,
      PAD,
      PAD,
      GRID - PAD * 2,
      GRID - PAD * 2,
    );

    const data = context.getImageData(0, 0, GRID, GRID).data;
    const mask = new Uint8Array(GRID * GRID);
    let ink = 0;
    for (let index = 0; index < mask.length; index += 1) {
      if (data[index * 4 + 3] > 24) {
        mask[index] = 1;
        ink += 1;
      }
    }

    return {
      mask,
      ink,
      aspect: (bounds.right - bounds.left) / (bounds.bottom - bounds.top),
    };
  }

  function thin(mask) {
    const source = new Uint8Array(mask);
    const result = new Uint8Array(mask);
    const at = (x, y) => (x < 0 || y < 0 || x >= GRID || y >= GRID ? 0 : source[y * GRID + x]);
    const removeAt = [];
    const foreground = (value) => (value ? 1 : 0);

    for (let pass = 0; pass < 32; pass += 1) {
      let changed = false;

      for (let step = 0; step < 2; step += 1) {
        removeAt.length = 0;
        for (let y = 1; y < GRID - 1; y += 1) {
          for (let x = 1; x < GRID - 1; x += 1) {
            const index = y * GRID + x;
            if (!source[index]) continue;

            const p2 = foreground(at(x, y - 1));
            const p3 = foreground(at(x + 1, y - 1));
            const p4 = foreground(at(x + 1, y));
            const p5 = foreground(at(x + 1, y + 1));
            const p6 = foreground(at(x, y + 1));
            const p7 = foreground(at(x - 1, y + 1));
            const p8 = foreground(at(x - 1, y));
            const p9 = foreground(at(x - 1, y - 1));
            const count = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
            if (count < 2 || count > 6) continue;

            const sequence = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
            let transitions = 0;
            for (let i = 0; i < 8; i += 1) {
              if (sequence[i] === 0 && sequence[i + 1] === 1) transitions += 1;
            }
            if (transitions !== 1) continue;

            const first = step === 0
              ? p2 * p4 * p6 === 0 && p4 * p6 * p8 === 0
              : p2 * p4 * p8 === 0 && p2 * p6 * p8 === 0;
            if (first) removeAt.push(index);
          }
        }

        for (const index of removeAt) source[index] = 0;
        if (removeAt.length) changed = true;
      }

      if (!changed) break;
    }

    // Keep all eroded foreground components, including isolated dots.
    for (let index = 0; index < source.length; index += 1) {
      result[index] = source[index] ? 1 : 0;
    }
    return result;
  }

  function countMask(mask) {
    let count = 0;
    for (let index = 0; index < mask.length; index += 1) {
      if (mask[index]) count += 1;
    }
    return count;
  }

  function dilateMask(mask, radius) {
    const distance = distanceField(mask);
    const result = new Uint8Array(mask.length);
    for (let index = 0; index < mask.length; index += 1) {
      if (distance[index] <= radius) result[index] = 1;
    }
    return result;
  }

  function prepareReference(image) {
    const source = document.createElement("canvas");
    source.width = image.naturalWidth;
    source.height = image.naturalHeight;
    const sourceContext = source.getContext("2d", { willReadFrequently: true });
    sourceContext.drawImage(image, 0, 0);
    const data = sourceContext.getImageData(0, 0, source.width, source.height).data;
    const bounds = alphaBounds(data, source.width, source.height, 20);
    if (!bounds) throw new Error("Пустой эталон");

    const normalized = normalizeSource(image, bounds, 20);
    const rawSkeleton = thin(dilateMask(normalized.mask, 2));
    const skeleton = normalizeSkeleton(rawSkeleton);
    return {
      ...normalized,
      skeleton: skeleton.mask,
      skeletonInk: skeleton.ink,
      aspect: skeleton.aspect,
      distance: distanceField(skeleton.mask),
    };
  }

  async function referenceFor(symbol) {
    if (shapeCache.has(symbol.id)) return shapeCache.get(symbol.id);

    const promise = loadImage(shapePath(symbol)).then((image) => {
      const prepared = prepareReference(image);
      shapeCache.set(symbol.id, prepared);
      return prepared;
    });
    shapeCache.set(symbol.id, promise);
    return promise;
  }

  function canvasBounds(canvas) {
    const context = canvas.getContext("2d", { willReadFrequently: true });
    const data = context.getImageData(0, 0, canvas.width, canvas.height).data;
    return {
      bounds: alphaBounds(data, canvas.width, canvas.height, MIN_ALPHA),
      source: canvas,
    };
  }

  function compare(user, userDistance, reference) {
    let userCovered = 0;
    let refCovered = 0;

    for (let index = 0; index < GRID * GRID; index += 1) {
      if (user.skeleton[index] && reference.distance[index] <= TOLERANCE) userCovered += 1;
      if (reference.skeleton[index] && userDistance[index] <= TOLERANCE) refCovered += 1;
    }

    const precision = userCovered / Math.max(1, user.skeletonInk);
    const recall = refCovered / Math.max(1, reference.skeletonInk);
    const f1 = (2 * precision * recall) / Math.max(1e-9, precision + recall);
    const aspect = Math.min(user.aspect, reference.aspect) / Math.max(user.aspect, reference.aspect);
    return { precision, recall, f1, aspect };
  }

  async function preload(symbols) {
    await Promise.all(symbols.map((symbol) => referenceFor(symbol)));
  }

  const DETAIL_MIN = 58;
  const DETAIL_MAX = 162;

  function detailScore(user, userDistance, reference, referenceDistance) {
    let userTotal = 0;
    let userNear = 0;
    let refTotal = 0;
    let refNear = 0;

    for (let y = DETAIL_MIN; y < DETAIL_MAX; y += 1) {
      for (let x = DETAIL_MIN; x < DETAIL_MAX; x += 1) {
        const index = y * GRID + x;
        if (user.skeleton[index]) {
          userTotal += 1;
          if (referenceDistance[index] <= 4) userNear += 1;
        }
        if (reference.skeleton[index]) {
          refTotal += 1;
          if (userDistance[index] <= 4) refNear += 1;
        }
      }
    }

    const precision = userNear / Math.max(1, userTotal);
    const recall = refNear / Math.max(1, refTotal);
    const f1 = (2 * precision * recall) / Math.max(1e-9, precision + recall);
    return { f1, userTotal, refTotal };
  }

  async function grade(canvas, symbol, allSymbols) {
    const { bounds } = canvasBounds(canvas);
    if (!bounds) return null;

    const user = normalizeSource(canvas, bounds, MIN_ALPHA);
    if (!user.ink) return null;
    const rawSkeleton = thin(dilateMask(user.mask, 2));
    const skeleton = normalizeSkeleton(rawSkeleton);
    user.skeleton = skeleton.mask;
    user.skeletonInk = skeleton.ink;
    user.aspect = skeleton.aspect;

    const userDistance = distanceField(user.skeleton);
    const reference = await referenceFor(symbol);
    const own = compare(user, userDistance, reference);
    const shapeCorrect = own.precision >= 0.55 && own.recall >= 0.78 && own.f1 >= 0.8 && own.aspect >= 0.6;

    let bestOther = null;
    if (shapeCorrect && Array.isArray(allSymbols)) {
      for (const other of allSymbols) {
        if (other.id === symbol.id) continue;
        const otherReference = await referenceFor(other);
        const candidate = compare(user, userDistance, otherReference);
        if (!bestOther || candidate.f1 > bestOther.f1) {
          bestOther = { ...candidate, id: other.id };
        }
      }
    }

    let looksLikeOther = Boolean(
      shapeCorrect && bestOther && own.f1 < bestOther.f1 - 0.005,
    );
    let detailOwn = 0;
    let detailOther = 0;

    const bestOtherSymbol = bestOther ? allSymbols?.find((item) => item.id === bestOther.id) : null;
    if (shapeCorrect && bestOther && bestOtherSymbol?.color === symbol.color && own.f1 <= bestOther.f1 + 0.005) {
      const otherReference = await referenceFor(bestOther);
      const ownDetail = detailScore(user, userDistance, reference, reference.distance);
      const otherDetail = detailScore(user, userDistance, otherReference, otherReference.distance);
      detailOwn = ownDetail.f1;
      detailOther = otherDetail.f1;
      if (otherDetail.f1 > 0.35 && otherDetail.f1 > ownDetail.f1 + 0.08) {
        looksLikeOther = true;
      }
    }

    return {
      ...own,
      score: Math.round(own.f1 * 100),
      shapeCorrect,
      looksLikeOther,
      bestOtherId: bestOther?.id || null,
      bestOtherF1: bestOther?.f1 || 0,
      detailOwn,
      detailOther,
    };
  }

  window.TopoznakGrade = {
    grade,
    shapePath,
  };
})();
