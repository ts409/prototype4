window.addEventListener("load", () => {

    const canvas = document.getElementById("canvas");
    if (!canvas) return;

    const ctx = canvas.getContext("2d");

    // アニメーション表示用キャンバス
    const effectCanvas = document.getElementById("effectCanvas");
    const effectCtx = effectCanvas
        ? effectCanvas.getContext("2d")
        : null;

    let animationFrameId = null;
    let animationToken = 0;

    const colorPicker = document.getElementById("colorPicker");
    const sizeSlider = document.getElementById("sizeSlider");
    const sizeValue = document.getElementById("sizeValue");
    const penTypeSelect = document.getElementById("penType");

    const eraseButton = document.getElementById("eraseButton");
    const clearButton = document.getElementById("clearButton");
    const saveButton = document.getElementById("saveButton");
    const undoButton = document.getElementById("undoButton");
    const redoButton = document.getElementById("redoButton");
    const titleInput = document.getElementById("titleInput");

    let isDrawing = false;
    let isEraser = false;

    let lastX = 0;
    let lastY = 0;

    let currentColor = colorPicker?.value || "#ff6961";
    let brushSize = Number(sizeSlider?.value || 10);
    let penType = penTypeSelect?.value || "round";


    // =========================
    // Undo・Redo用の履歴
    // =========================

    const MAX_HISTORY = 50;

    let undoStack = [];
    let redoStack = [];

    function updateHistoryButtons() {
        if (undoButton) {
            undoButton.disabled = undoStack.length === 0;
        }

        if (redoButton) {
            redoButton.disabled = redoStack.length === 0;
        }
    }

    // 現在のキャンバスを保存
    function saveHistory() {
        undoStack.push(canvas.toDataURL("image/png"));

        if (undoStack.length > MAX_HISTORY) {
            undoStack.shift();
        }

        redoStack = [];

        updateHistoryButtons();
    }

    // 保存した状態をキャンバスに戻す
    function restoreCanvas(imageData) {
        const image = new Image();

        image.onload = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(image, 0, 0);
        };

        image.src = imageData;
    }

    // 一つ前に戻る
    function undo() {
        if (undoStack.length === 0 || isDrawing) return;

        redoStack.push(canvas.toDataURL("image/png"));

        const previousState = undoStack.pop();

        restoreCanvas(previousState);
        updateHistoryButtons();
    }

    // 一つ先に進む
    function redo() {
        if (redoStack.length === 0 || isDrawing) return;

        undoStack.push(canvas.toDataURL("image/png"));

        if (undoStack.length > MAX_HISTORY) {
            undoStack.shift();
        }

        const nextState = redoStack.pop();

        restoreCanvas(nextState);
        updateHistoryButtons();
    }

    undoButton?.addEventListener("click", undo);
    redoButton?.addEventListener("click", redo);

    updateHistoryButtons();


    // =========================
    // 座標取得・端の判定
    // =========================

    function getPosition(event) {
        const rect = canvas.getBoundingClientRect();

        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;

        const x = Math.max(
            0,
            Math.min(canvas.width, (event.clientX - rect.left) * scaleX)
        );

        const y = Math.max(
            0,
            Math.min(canvas.height, (event.clientY - rect.top) * scaleY)
        );

        return { x, y };
    }


    // =========================
    // インクの飛び散り
    // =========================

    function splashInk(x, y, color, size) {
        ctx.save();

        ctx.fillStyle = color;
        ctx.globalAlpha = 1;

        // 中心
        ctx.beginPath();
        ctx.arc(x, y, size * 0.8, 0, Math.PI * 2);
        ctx.fill();

        // 周囲の飛沫
        const count = Math.floor(15 + Math.random() * 21);

        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = size * (1.2 + Math.random() * 3.5);
            const radius = size * (0.08 + Math.random() * 0.3);

            ctx.beginPath();
            ctx.arc(
                x + Math.cos(angle) * distance,
                y + Math.sin(angle) * distance,
                radius,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }

        // 遠くに飛ぶ飛沫
        for (let i = 0; i < 5; i++) {
            const angle = Math.random() * Math.PI * 2;
            const distance = size * (3 + Math.random() * 4);
            const radius = size * (0.05 + Math.random() * 0.12);

            ctx.beginPath();
            ctx.arc(
                x + Math.cos(angle) * distance,
                y + Math.sin(angle) * distance,
                radius,
                0,
                Math.PI * 2
            );
            ctx.fill();
        }

        ctx.restore();
    }


    // =========================
    // スプラッシュボムのアニメーション
    // =========================

    function animateSplashBomb(x, y, color, size) {

        // アニメーション用Canvasがない場合は通常の飛び散り
        if (!effectCanvas || !effectCtx) {
            splashInk(x, y, color, size);
            return;
        }

        // 前のアニメーションを停止
        if (animationFrameId !== null) {
            cancelAnimationFrame(animationFrameId);
        }

        const token = ++animationToken;

        // インクが飛んでくる開始位置
        const startX = x - 100;
        const startY = y - 130;

        const startTime = performance.now();
        const duration = 350;

        function animate(now) {

            if (token !== animationToken) return;

            const progress = Math.min(
                (now - startTime) / duration,
                1
            );

            // 滑らかな減速
            const ease = 1 - Math.pow(1 - progress, 3);

            const currentX = startX + (x - startX) * ease;
            const currentY = startY + (y - startY) * ease;

            effectCtx.clearRect(
                0,
                0,
                effectCanvas.width,
                effectCanvas.height
            );

            if (progress < 1) {

                effectCtx.save();

                effectCtx.fillStyle = color;
                effectCtx.shadowColor = color;
                effectCtx.shadowBlur = 12;

                effectCtx.beginPath();
                effectCtx.arc(
                    currentX,
                    currentY,
                    size * 0.65,
                    0,
                    Math.PI * 2
                );
                effectCtx.fill();

                effectCtx.restore();

                animationFrameId = requestAnimationFrame(animate);

            } else {

                effectCtx.clearRect(
                    0,
                    0,
                    effectCanvas.width,
                    effectCanvas.height
                );

                // 到着した位置でインクを飛び散らせる
                splashInk(x, y, color, size);

                animationFrameId = null;
            }
        }

        animationFrameId = requestAnimationFrame(animate);
    }


    // =========================
    // ペンの描画
    // =========================

    function drawInk(x1, y1, x2, y2) {

        ctx.save();

        // 消しゴム
        if (isEraser) {
            ctx.globalCompositeOperation = "destination-out";
            ctx.lineWidth = brushSize;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();

            ctx.restore();
            return;
        }

        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = currentColor;
        ctx.strokeStyle = currentColor;

        const distance = Math.hypot(x2 - x1, y2 - y1);

        // 丸ペン
        if (penType === "round") {
            ctx.lineWidth = brushSize;
            ctx.lineCap = "round";
            ctx.lineJoin = "round";

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }

        // 角ペン
        else if (penType === "square") {
            ctx.lineWidth = brushSize;
            ctx.lineCap = "square";
            ctx.lineJoin = "bevel";

            ctx.beginPath();
            ctx.moveTo(x1, y1);
            ctx.lineTo(x2, y2);
            ctx.stroke();
        }

        // スプレー
        else if (penType === "spray") {
            const steps = Math.max(1, Math.ceil(distance / 3));

            for (let i = 0; i <= steps; i++) {
                const t = i / steps;

                const centerX = x1 + (x2 - x1) * t;
                const centerY = y1 + (y2 - y1) * t;

                for (let j = 0; j < 5; j++) {
                    const angle = Math.random() * Math.PI * 2;
                    const radius = Math.random() * brushSize * 1.3;

                    const particleX = centerX + Math.cos(angle) * radius;
                    const particleY = centerY + Math.sin(angle) * radius;

                    ctx.globalAlpha = Math.random() * 0.5 + 0.5;

                    ctx.beginPath();
                    ctx.arc(
                        particleX,
                        particleY,
                        Math.random() * 1.8 + 0.6,
                        0,
                        Math.PI * 2
                    );
                    ctx.fill();
                }
            }
        }

        // スプラッシュ
        else if (penType === "splash") {
            const steps = Math.max(
                1,
                Math.ceil(distance / Math.max(brushSize * 0.8, 1))
            );

            for (let i = 0; i <= steps; i++) {
                const t = i / steps;

                const splashX = x1 + (x2 - x1) * t;
                const splashY = y1 + (y2 - y1) * t;

                splashInk(splashX, splashY, currentColor, brushSize);
            }
        }

        ctx.restore();
    }


    // =========================
    // 描画開始
    // =========================

    canvas.addEventListener("pointerdown", (event) => {
        event.preventDefault();

        if (isDrawing) return;

        isDrawing = true;

        // 描画前の状態を保存
        saveHistory();

        try {
            canvas.setPointerCapture(event.pointerId);
        } catch (error) {
            // Pointer Captureが使えない場合も描画を続行
        }

        const pos = getPosition(event);

        lastX = pos.x;
        lastY = pos.y;

        // スプラッシュペンの場合だけアニメーションを実行
        if (!isEraser && penType === "splash") {
            animateSplashBomb(
                pos.x,
                pos.y,
                currentColor,
                brushSize
            );
        }

        // それ以外のペン・消しゴムは通常どおり描画
        else {
            drawInk(
                pos.x,
                pos.y,
                pos.x + 0.01,
                pos.y + 0.01
            );
        }
    });


    // =========================
    // ドラッグ中
    // =========================

    canvas.addEventListener("pointermove", (event) => {
        if (!isDrawing) return;

        event.preventDefault();

        const pos = getPosition(event);

        drawInk(lastX, lastY, pos.x, pos.y);

        lastX = pos.x;
        lastY = pos.y;
    });


    // =========================
    // 描画終了
    // =========================

    function stopDrawing(event) {
        if (!isDrawing) return;

        isDrawing = false;

        if (
            event &&
            canvas.hasPointerCapture(event.pointerId)
        ) {
            canvas.releasePointerCapture(event.pointerId);
        }
    }

    canvas.addEventListener("pointerup", stopDrawing);
    canvas.addEventListener("pointercancel", stopDrawing);

    canvas.addEventListener("lostpointercapture", () => {
        isDrawing = false;
    });


    // =========================
    // 色変更
    // =========================

    if (colorPicker) {
        colorPicker.addEventListener("input", () => {
            currentColor = colorPicker.value;
        });
    }


    // =========================
    // サイズ変更
    // =========================

    if (sizeSlider) {
        sizeSlider.addEventListener("input", () => {
            brushSize = Number(sizeSlider.value);

            if (sizeValue) {
                sizeValue.textContent = brushSize + "px";
            }
        });
    }


    // =========================
    // ペン変更
    // =========================

    if (penTypeSelect) {
        penTypeSelect.addEventListener("change", () => {
            penType = penTypeSelect.value;
        });
    }


    // =========================
    // 消しゴム
    // =========================

    if (eraseButton) {
        eraseButton.addEventListener("click", () => {
            isEraser = !isEraser;

            eraseButton.classList.toggle("active", isEraser);

            eraseButton.textContent = isEraser
                ? "ペンに戻す"
                : "消しゴム";
        });
    }


    // =========================
    // 全消去
    // =========================

    if (clearButton) {
        clearButton.addEventListener("click", () => {
            if (!confirm("キャンバスの内容をすべて消去しますか？")) {
                return;
            }

            if (isDrawing) {
                return;
            }

            // 実行中のアニメーションを停止
            animationToken++;

            if (animationFrameId !== null) {
                cancelAnimationFrame(animationFrameId);
            }

            animationFrameId = null;

            saveHistory();

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            if (effectCtx && effectCanvas) {
                effectCtx.clearRect(
                    0,
                    0,
                    effectCanvas.width,
                    effectCanvas.height
                );
            }

            updateHistoryButtons();
        });
    }


    // =========================
    // PNG保存
    // =========================

    if (saveButton) {
        saveButton.addEventListener("click", () => {
            const title = titleInput?.value.trim() || "EmoColor作品";

            const saveCanvas = document.createElement("canvas");
            saveCanvas.width = canvas.width;
            saveCanvas.height = canvas.height;

            const saveCtx = saveCanvas.getContext("2d");

            // 白背景
            saveCtx.fillStyle = "#ffffff";
            saveCtx.fillRect(0, 0, saveCanvas.width, saveCanvas.height);

            // 描画内容をコピー
            saveCtx.drawImage(canvas, 0, 0);

            const link = document.createElement("a");
            link.download = title + ".png";
            link.href = saveCanvas.toDataURL("image/png");
            link.click();
        });
    }

});