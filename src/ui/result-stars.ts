import Assets from './assets';

const SPARKLE_DIRECTIONS = [
  [-34, -25], [-9, -39], [23, -34], [38, -8],
  [31, 26], [7, 39], [-26, 31], [-39, 4],
] as const;

/** Creates the one-shot, production victory stars without affecting score logic. */
export function createVictoryStars(count: number): DocumentFragment {
  const stars = document.createDocumentFragment();
  for (let starIndex = 0; starIndex < Math.max(0, Math.min(3, count)); starIndex += 1) {
    const star = document.createElement('span');
    star.className = 'result-star';
    star.dataset.star = String(starIndex + 1);
    star.style.setProperty('--star-delay', `${starIndex * 250}ms`);

    const glow = document.createElement('span');
    glow.className = 'result-star__glow';
    glow.setAttribute('aria-hidden', 'true');
    star.append(glow);

    const image = document.createElement('img');
    image.className = 'result-star__image';
    image.src = Assets.result.victoryStar;
    image.alt = '';
    image.setAttribute('aria-hidden', 'true');
    star.append(image);

    const sparkles = document.createElement('span');
    sparkles.className = 'result-star__sparkles';
    sparkles.setAttribute('aria-hidden', 'true');
    SPARKLE_DIRECTIONS.forEach(([x, y], sparkleIndex) => {
      const sparkle = document.createElement('i');
      sparkle.className = 'result-star__sparkle';
      sparkle.style.setProperty('--sparkle-x', `${x}%`);
      sparkle.style.setProperty('--sparkle-y', `${y}%`);
      sparkle.style.setProperty('--sparkle-size', `${4 + sparkleIndex % 3}px`);
      sparkle.style.setProperty('--sparkle-duration', `${420 + sparkleIndex * 20}ms`);
      sparkles.append(sparkle);
    });
    star.append(sparkles);
    stars.append(star);
  }
  return stars;
}
