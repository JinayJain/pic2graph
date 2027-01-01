var pixels;

let thresh = 10;
const MAX_LINES = 5000;

function processImg() {
    var uploader = document.querySelector("input[type=file]").files[0];
    var reader = new FileReader();
    var img = new Image();

    reader.addEventListener("load", () => {
        img.src = reader.result;
    });

    if (uploader) {
        reader.readAsDataURL(uploader);
    }

    img.onload = () => {
        let output = document.querySelector("#result");
        let filename = document.getElementById("filename");
        let size = Math.max(img.width, img.height);

        // Detailed images make more lines than Desmos can draw, so keep shrinking
        // until the result fits. A 64px image can never go over the limit.
        let lines = traceLines(img, size);
        for (let smaller of [512, 384, 256, 192, 128, 96, 64]) {
            if (lines) break;
            if (smaller < size) lines = traceLines(img, smaller);
        }

        filename.innerText = uploader.name;
        if (pixels.width !== img.width || pixels.height !== img.height) {
            filename.innerText += ` (shrunk to ${pixels.width} x ${pixels.height} so it fits in Desmos)`;
        }

        output.value = lines.map(getLineEquation).join("");
        output.select();
    };
}

// Draws the image with its longest side at maxSize and traces the edges between
// colors. Returns null if that takes too many lines.
function traceLines(img, maxSize) {
    var canvas = document.getElementById("cnvs");
    var ctx = canvas.getContext("2d");
    let scale = maxSize / Math.max(img.width, img.height);

    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));

    // keep hard edges, since blending would add extra colors to trace
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);

    let lines = [];

    // horizontal lines

    for (let y = 0; y < pixels.height; y++) {
        let hasLine = false;
        let lineStart = -1;
        for (let x = 0; x < pixels.width; x++) {
            let pixLine = false;
            for (let k = 0; k < 4; k++) {
                if (
                    Math.abs(getPixel(x, y, k) - getPixel(x, y + 1, k)) >=
                    thresh
                ) {
                    pixLine = true;
                    break;
                }
            }

            if (pixLine) {
                if (!hasLine) {
                    hasLine = true;
                    lineStart = getX(x);
                }
            } else {
                if (hasLine) {
                    lines.push({
                        dir: 1,
                        offset: getY(y) - 1,
                        start: lineStart,
                        end: getX(x),
                    });
                    if (lines.length >= MAX_LINES) return null;

                    hasLine = false;
                }
            }
        }

        if (hasLine) {
            lines.push({
                dir: 1,
                offset: getY(y) - 1,
                start: lineStart,
                end: getX(pixels.width),
            });

            hasLine = false;
        }
    }

    // vertical lines
    for (let x = 0; x < pixels.width; x++) {
        let hasLine = false;
        let lineStart = -1;
        for (let y = pixels.height - 1; y >= 0; y--) {
            let pixLine = false;
            for (let k = 0; k < 4; k++) {
                if (
                    Math.abs(getPixel(x, y, k) - getPixel(x + 1, y, k)) >=
                    thresh
                ) {
                    pixLine = true;
                    break;
                }
            }

            if (pixLine) {
                if (!hasLine) {
                    hasLine = true;
                    lineStart = getY(y);
                }
            } else {
                if (hasLine) {
                    lines.push({
                        dir: 0,
                        offset: getX(x) + 1,
                        start: lineStart - 1,
                        end: getY(y) - 1,
                    });

                    if (lines.length >= MAX_LINES) return null;

                    hasLine = false;
                }
            }
        }
        if (hasLine) {
            lines.push({
                dir: 0,
                offset: getX(x) + 1,
                start: lineStart - 1,
                end: getY(pixels.height) - 1,
            });

            hasLine = false;
        }
    }

    return lines;
}

async function copyToClipboard() {
    var copyText = document.querySelector("#result");
    await navigator.clipboard.writeText(copyText.value);

    var copyStatus = document.getElementById("copy-status");
    copyStatus.innerText = "Copied!";

    setTimeout(() => {
        copyStatus.innerText = "";
    }, 1000);
}

function getLineEquation(line) {
    if (line.dir == 0) {
        return (
            "x = " +
            line.offset +
            "\\left\\{" +
            line.start +
            "\\le y \\le" +
            line.end +
            "\\right\\}\n"
        );
    } else {
        return (
            "y = " +
            line.offset +
            "\\left\\{" +
            line.start +
            "\\le x \\le" +
            line.end +
            "\\right\\}\n"
        );
    }
}

function getPixel(i, j, c) {
    return pixels.data[j * 4 * pixels.width + 4 * i + c];
}

function getX(x) {
    return x - pixels.width / 2;
}
function getY(y) {
    return -y + pixels.height / 2;
}
