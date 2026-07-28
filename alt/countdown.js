// ============================================================
// GLOBAL
// ============================================================

let jadwal = {};
let jeda = [];

let statusJadwal = false;

const today_date =
    new Date().toISOString().split("T")[0];


// ============================================================
// KONFIGURASI COUNTDOWN
// ============================================================

const AZAN_DURASI = 2; // menit
const BEEP_DURASI = 10; // detik
const KHUTBAH_MULAI_SEBELUM = 10; // menit sebelum Zuhur
const KHUTBAH_TOTAL = 90; // total khutbah + sholat Jumat


// ============================================================
// CACHE
// ============================================================

const COUNTDOWN_CACHE_KEY =
    "MASJID_COUNTDOWN_STATE";

// ============================================================
// STATUS COUNTDOWN
// ============================================================

let countdownState = {
    mode: "waiting",
    prayer: null,
    startTime: null,
    endTime: null,
    isJumat: false,
    // Penanda agar audio tidak dimainkan ulang
    azanBeepPlayed: false,
    iqomahBeepPlayed: false
};


// ============================================================
// AUDIO GLOBAL
// ============================================================

let audioStartAzan = null;
let audioEndIqomah = null;
let audioUnlocked = false;

// ============================================================
// URL AUDIO
// ============================================================

const BEEP_AUDIO_URL =
    "https://masarmuttaqi.github.io/masjid-info/src/audio/beep-alarm-366507.mp3";

// ============================================================
// INIT AUDIO
// ============================================================

function initAudio() {

    // Audio awal Adzan
    if (!audioStartAzan) {
        audioStartAzan = new Audio(BEEP_AUDIO_URL);
        audioStartAzan.preload = "auto";
        audioStartAzan.volume = 1.0;
    }

    // Audio akhir Iqomah
    if (!audioEndIqomah) {
        audioEndIqomah = new Audio(BEEP_AUDIO_URL);
        audioEndIqomah.preload = "auto";
        audioEndIqomah.volume = 1.0;
    }

}


// ============================================================
// UNLOCK AUDIO
// Dipanggil ketika user melakukan interaksi
// ============================================================

function unlockAudio() {
    initAudio();

    if (audioUnlocked) {
        return;
    }

    if (!audioStartAzan) {
        return;
    }

    audioStartAzan.currentTime = 0;
    audioStartAzan.muted = true;

    const playPromise = audioStartAzan.play();

    if (playPromise !== undefined) {

        playPromise
            .then(() => {
                audioStartAzan.pause();
                audioStartAzan.currentTime = 0;
                audioStartAzan.muted = false;
                audioUnlocked = true;
                console.log("🔓 Audio berhasil di-unlock");
            })
            .catch(error => {
                audioStartAzan.muted = false;
                console.warn(
                    "⚠️ Audio belum diizinkan browser:",
                    error
                );
            });
    }
}


// ============================================================
// EVENT USER INTERACTION
// ============================================================

document.addEventListener(
    "click",
    unlockAudio,
    { once: true }
);

document.addEventListener(
    "touchstart",
    unlockAudio,
    { once: true }
);

document.addEventListener(
    "pointerdown",
    unlockAudio,
    { once: true }
);


// ============================================================
// INIT AUDIO SAAT LOAD
// ============================================================

window.addEventListener(
    "load",
    function () {

        initAudio();

    }
);


// ============================================================
// PLAY BEEP
// Maksimal 10 detik
// ============================================================

function playBeep(audio,label) {
    if (!audio) {
        console.warn("⚠️ Audio belum tersedia:",label);
        return;
    }

    if (!audioUnlocked) {
        console.warn("⚠️ Audio belum di-unlock:",label);
        return;
    }


    // Hentikan audio sebelumnya
    audio.pause();
    audio.currentTime = 0;
    audio.muted = false;

    const playPromise =
        audio.play();


    if (playPromise !== undefined) {

        playPromise
            .then(() => {
                console.log("🔊 Beep dimulai:",label);
                // Stop otomatis setelah 10 detik
                setTimeout(
                    function () {
                        if (!audio.paused) {
                            audio.pause();
                            audio.currentTime = 0;
                            console.log("🔇 Beep selesai:",label);
                        }
                    },
                    BEEP_DURASI * 1000
                );

            })
            .catch(error => {

                console.warn("❌ Gagal memainkan audio:",label,error);

            });
    }
}


// ============================================================
// BEEP AWAL ADZAN
// ============================================================

function playStartAzan() {

    initAudio();


    playBeep(
        audioStartAzan,
        "Awal Adzan"
    );

}


// ============================================================
// BEEP AKHIR IQOMAH
// ============================================================

function playEndIqomah() {
    initAudio();
    playBeep(
        audioEndIqomah,
        "Akhir Iqomah"
    );
}


// ============================================================
// LOAD JADWAL SHOLAT
// ============================================================

fetch(
    "https://masarmuttaqi.github.io/masjid-info/src/json/JadwalSholat.json"
)

    .then(
        response => response.json()
    )

    .then(
        data => {

            // Cari data hari ini
            const dataHariIni =
                data.find(
                    item =>
                        item.TANGGAL ===
                        today_date
                );
            // Status jadwal
            statusJadwal =
                !!dataHariIni;

            // ================================================
            // JIKA DATA TIDAK DITEMUKAN
            // ================================================
            if (!dataHariIni) {

                console.warn(
                    "Jadwal sholat hari ini tidak ditemukan"
                );

                //if (
                //    typeof showPopup ===
                //    "function"
                //) {

                 //   showPopup(
                  //      "Jadwal sholat hari ini tidak tersedia."
                  //  );

               // }

                return;

            }


            // ================================================
            // URUTAN SHOLAT
            // ================================================

            const urutanSholat = [
                "IMSAK",
                "SUBUH",
                "TERBIT",
                "DUHA",
                "ZUHUR",
                "ASAR",
                "MAGRIB",
                "ISYA"
            ];


            // ================================================
            // MAPPING
            // KEY DIUBAH MENJADI LOWERCASE
            // ================================================

            jadwal =
                Object.fromEntries(
                    urutanSholat
                        .filter(
                            key =>
                                dataHariIni[key] !==
                                undefined
                        )
                        .map(
                            key => [
                                key.toLowerCase(),
                                dataHariIni[key]
                            ]
                        )
                );


            //console.log("Status jadwal:",statusJadwal);
            //console.log("Jadwal:",jadwal);


            // ================================================
            // RENDER JADWAL
            // ================================================

            if (
                typeof renderJadwal ===
                "function"
            ) {

                renderJadwal();

            }


            // ================================================
            // RESTORE COUNTDOWN
            // ================================================

            restoreCountdownState();


            // ================================================
            // UPDATE
            // ================================================

            updateCountdown();

        }

    )

    .catch(
        err => {

            console.error(
                "Gagal mengambil jadwal sholat:",
                err
            );

        }
    );


// ============================================================
// URUTAN WAKTU SHOLAT
// ============================================================

function getPrayerTimes() {

    const now =
        new Date();


    const order = [
        ["imsak", "Imsak"],
        ["subuh", "Subuh"],
        ["terbit", "Terbit"],
        ["duha", "Dhuha"],
        ["zuhur", "Zuhur"],
        ["asar", "Asar"],
        ["magrib", "Magrib"],
        ["isya", "Isya"]
    ];


    if (
        !jadwal ||
        Object.keys(jadwal).length === 0
    ) {

        return [];

    }


    return order

        .map(
            ([key, label]) => {

                const waktu =
                    jadwal[key];


                if (!waktu) {

                    return null;

                }


                const [
                    h,
                    m
                ] =
                    waktu.split(":");


                const d =
                    new Date(now);


                d.setHours(
                    Number(h),
                    Number(m),
                    0,
                    0
                );


                return {
                    name: label,
                    key: key,
                    time: d
                };

            }
        )

        .filter(Boolean);

}


// ============================================================
// CURRENT PRAYER
// ============================================================

function getCurrentPrayerTime() {

    const now =
        new Date();


    const prayers =
        getPrayerTimes();


    for (
        let i =
            prayers.length - 1;
        i >= 0;
        i--
    ) {

        if (
            now >=
            prayers[i].time
        ) {
            return prayers[i];
        }

    }


    return null;

}


// ============================================================
// NEXT PRAYER
// ============================================================

function getNextPrayerTime() {

    const now = new Date();
    const prayers = getPrayerTimes();
    return prayers.find(
        p =>
            now <
            p.time
    ) || null;

}


// ============================================================
// JEDA IQOMAH
// ============================================================

function jedaIqomah(
    target
) {

    const hasil =
        jeda.find(
            item =>
                item.jeda_iqomah ===
                target
        );


    return hasil
        ? Number(hasil.menit)
        : 0;

}


// ============================================================
// DURASI JAMAAH
// ============================================================

function durasiJamaah(
    target
) {

    const hasil =
        jeda.find(
            item =>
                item.jeda_iqomah ===
                target
        );


    return hasil
        ? Number(hasil.jamaah)
        : 0;

}


// ============================================================
// SAVE COUNTDOWN STATE
// ============================================================

function saveCountdownState() {

    const data = {

        ...countdownState,

        savedAt:
            Date.now(),

        date:
            today_date

    };


    localStorage.setItem(

        COUNTDOWN_CACHE_KEY,

        JSON.stringify(data)

    );

}


// ============================================================
// RESTORE COUNTDOWN STATE
// ============================================================

function restoreCountdownState() {

    const saved =
        localStorage.getItem(
            COUNTDOWN_CACHE_KEY
        );


    if (!saved) {

        return false;

    }


    try {

        const data =
            JSON.parse(saved);


        // ================================================
        // HANYA BERLAKU HARI INI
        // ================================================

        if (
            data.date !==
            today_date
        ) {

            clearCountdownState();

            return false;

        }


        // ================================================
        // STATE SUDAH SELESAI
        // ================================================

        if (
            data.endTime &&
            Date.now() >=
            data.endTime
        ) {

            clearCountdownState();

            return false;

        }


        // ================================================
        // RESTORE
        // ================================================

        countdownState = {

            mode:
                data.mode ||
                "waiting",

            prayer:
                data.prayer ||
                null,

            startTime:
                data.startTime ||
                null,

            endTime:
                data.endTime ||
                null,

            isJumat:
                data.isJumat === true,

            azanBeepPlayed:
                data.azanBeepPlayed === true,

            iqomahBeepPlayed:
                data.iqomahBeepPlayed === true

        };


        console.log( "🔒 Countdown dipulihkan:",countdownState);
        return true;

    }

    catch (error) {

        console.warn("Gagal restore countdown:",error);

        clearCountdownState();


        return false;

    }

}


// ============================================================
// CLEAR COUNTDOWN
// ============================================================

function clearCountdownState() {

    localStorage.removeItem(
        COUNTDOWN_CACHE_KEY
    );


    countdownState = {

        mode:
            "waiting",
        prayer:
            null,
        startTime:
            null,
        endTime:
            null,
        isJumat:
            false,
        azanBeepPlayed:
            false,
        iqomahBeepPlayed:
            false

    };

}


// ============================================================
// SET COUNTDOWN STATE
// ============================================================

function setCountdownState(

    mode,

    prayer,

    startTime,

    endTime,

    isJumat = false

) {

    countdownState = {

        mode:
            mode,

        prayer:
            prayer,

        startTime:
            startTime,

        endTime:
            endTime,

        isJumat:
            isJumat,

        azanBeepPlayed:
            false,

        iqomahBeepPlayed:
            false

    };


    saveCountdownState();

}


// ============================================================
// FORMAT COUNTDOWN
// ============================================================

function formatCountdown(
    diff
) {

    if (
        diff < 0
    ) {

        diff = 0;

    }


    const totalSeconds =
        Math.floor(
            diff / 1000
        );


    const hours =
        Math.floor(
            totalSeconds /
            3600
        );


    const minutes =
        Math.floor(
            (
                totalSeconds %
                3600
            ) / 60
        );


    const seconds =
        totalSeconds %
        60;


    return [

        String(hours)
            .padStart(
                2,
                "0"
            ),

        String(minutes)
            .padStart(
                2,
                "0"
            ),

        String(seconds)
            .padStart(
                2,
                "0"
            )

    ].join(
        " : "
    );

}


// ============================================================
// UPDATE COUNTDOWN UTAMA
// ============================================================

function updateCountdown() {

    // ================================================
    // VALIDASI JADWAL
    // ================================================

    if (
        !jadwal ||
        Object.keys(jadwal).length === 0
    ) {

        return;

    }


    const now =
        new Date();


    const nowMs =
        now.getTime();


    const prayers =
        getPrayerTimes();


    if (
        !prayers.length
    ) {

        return;

    }


    // ========================================================
    // 1. PROSES STATE AKTIF
    // ========================================================

    if (

        countdownState.endTime &&

        nowMs <
        countdownState.endTime

    ) {


        const diff =

            countdownState.endTime -
            nowMs;


        // ====================================================
        // ADZAN
        // ====================================================

        if (
            countdownState.mode ===
            "azan"
        ) {

            $("#statusSholat")
                .html(
                    "Adzan " +
                    countdownState.prayer
                );


            $("#Nextprayer")
                .html(
                    countdownState.prayer
                );


            $("#countdown")
                .html(
                    formatCountdown(diff)
                )
                .show();


            return;

        }


        // ====================================================
        // IQOMAH
        // ====================================================

        if (
            countdownState.mode ===
            "iqomah"
        ) {

            $("#statusSholat")
                .html(
                    "Menuju Iqomah " +
                    countdownState.prayer
                );


            $("#Nextprayer")
                .html(
                    countdownState.prayer
                );


            $("#countdown")
                .html(
                    formatCountdown(diff)
                )
                .show();


            return;

        }


        // ====================================================
        // JAMAAH
        // ====================================================

        if (
            countdownState.mode ===
            "jamaah"
        ) {

            $("#statusSholat")
                .html(
                    "Sholat " +
                    countdownState.prayer +
                    " berjamaah"
                );


            $("#Nextprayer")
                .html(
                    countdownState.prayer
                );


            $("#countdown")
                .html(
                    formatCountdown(diff)
                )
                .show();


            return;

        }


        // ====================================================
        // JUMATAN
        // ====================================================

        if (
            countdownState.mode ===
            "jumatan"
        ) {

            $("#statusSholat")
                .html(
                    "Khutbah dan sholat Jum'at sedang berlangsung"
                );


            $("#Nextprayer")
                .html(
                    "Sholat Jum'at"
                );


            $("#countdown")
                .html(
                    formatCountdown(diff)
                )
                .show();


            $("#NextPrayerTime")
                .hide();


            return;

        }

    }


    // ========================================================
    // 2. STATE SEBELUMNYA SELESAI
    // ========================================================

    if (

        countdownState.endTime &&

        nowMs >=
        countdownState.endTime

    ) {


        const mode =
            countdownState.mode;


        const prayerName =
            countdownState.prayer;


        // ====================================================
        // ADZAN SELESAI → IQOMAH
        // ====================================================

        if (
            mode ===
            "azan"
        ) {


            const prayer =
                prayers.find(
                    p =>
                        p.name ===
                        prayerName
                );


            if (prayer) {


                const menitIqomah =
                    jedaIqomah(
                        prayer.name
                    );


                const iqomahEnd =

                    prayer.time.getTime() +

                    menitIqomah *
                    60000;


                // ============================================
                // JIKA IQOMAH = 0
                // LANGSUNG JAMAAH
                // ============================================

                if (
                    menitIqomah <= 0
                ) {


                    const durasi =
                        durasiJamaah(
                            prayer.name
                        );


                    if (
                        durasi <= 0
                    ) {

                        clearCountdownState();

                        return;

                    }


                    const jamaahEnd =

                        nowMs +

                        durasi *
                        60000;


                    setCountdownState(

                        "jamaah",

                        prayer.name,

                        nowMs,

                        jamaahEnd,

                        false

                    );


                    return;

                }


                // ============================================
                // MASUK IQOMAH
                // ============================================

                setCountdownState(

                    "iqomah",

                    prayer.name,

                    prayer.time.getTime(),

                    iqomahEnd,

                    false

                );


                return;

            }

        }


        // ====================================================
        // IQOMAH SELESAI → JAMAAH
        // ====================================================

        if (
            mode ===
            "iqomah"
        ) {


            const prayer =
                prayers.find(
                    p =>
                        p.name ===
                        prayerName
                );


            if (prayer) {


                // ============================================
                // BEEP AKHIR IQOMAH
                // ============================================

                if (
                    !countdownState.iqomahBeepPlayed
                ) {


                    playEndIqomah();


                    countdownState.iqomahBeepPlayed =
                        true;


                    saveCountdownState();

                }


                // ============================================
                // DURASI JAMAAH
                // ============================================

                const durasi =
                    durasiJamaah(
                        prayer.name
                    );


                // ============================================
                // JIKA DURASI JAMAAH = 0
                // ============================================

                if (
                    durasi <= 0
                ) {

                    clearCountdownState();

                    return;

                }


                const jamaahEnd =

                    nowMs +

                    durasi *
                    60000;


                // ============================================
                // MASUK JAMAAH
                // ============================================

                setCountdownState(

                    "jamaah",

                    prayer.name,

                    nowMs,

                    jamaahEnd,

                    false

                );


                return;

            }

        }


        // ====================================================
        // JAMAAH SELESAI
        // ====================================================

        if (
            mode ===
            "jamaah"
        ) {

            clearCountdownState();

        }


        // ====================================================
        // JUMATAN SELESAI
        // ====================================================

        if (
            mode ===
            "jumatan"
        ) {

            clearCountdownState();

        }

    }


    // ========================================================
    // 3. KHUSUS SHOLAT JUMAT
    // ========================================================

    if (
        now.getDay() === 5
    ) {


        const zuhur =
            prayers.find(
                p =>
                    p.name ===
                    "Zuhur"
            );


        if (zuhur) {


            const mulaiKhutbah =

                zuhur.time.getTime() -

                KHUTBAH_MULAI_SEBELUM *
                60000;


            const selesaiJumat =

                mulaiKhutbah +

                KHUTBAH_TOTAL *
                60000;


            if (

                nowMs >=
                mulaiKhutbah &&

                nowMs <
                selesaiJumat

            ) {


                // ==========================================
                // SET STATE JUMAT
                // ==========================================

                if (

                    countdownState.mode !==
                    "jumatan"

                ) {


                    setCountdownState(

                        "jumatan",

                        "Zuhur",

                        mulaiKhutbah,

                        selesaiJumat,

                        true

                    );

                }


                const diff =

                    selesaiJumat -
                    nowMs;


                $("#statusSholat")
                    .html(
                        "Khutbah dan sholat Jum'at sedang berlangsung"
                    );


                $("#Nextprayer")
                    .html(
                        "Sholat Jum'at"
                    );


                $("#countdown")
                    .html(
                        formatCountdown(diff)
                    )
                    .show();


                $("#NextPrayerTime")
                    .hide();


                return;

            }

        }

    }


    // ========================================================
    // 4. CARI SHOLAT YANG SUDAH / SEDANG BERLANGSUNG
    // ========================================================

    const currentPrayer =
        getCurrentPrayerTime();


    if (currentPrayer) {


        const prayerTime =

            currentPrayer.time.getTime();


        // ====================================================
        // BATAS AKHIR ADZAN
        // ====================================================

        const azanEnd =

            prayerTime +

            AZAN_DURASI *
            60000;


        // ====================================================
        // SEDANG ADZAN
        // ====================================================

        if (

            nowMs >=
            prayerTime &&

            nowMs <
            azanEnd

        ) {


            // ==============================================
            // BARU MEMASUKI ADZAN
            // ==============================================

            if (

                countdownState.mode !==
                "azan" ||

                countdownState.prayer !==
                currentPrayer.name

            ) {


                setCountdownState(

                    "azan",

                    currentPrayer.name,

                    prayerTime,

                    azanEnd,

                    false

                );


                // ==========================================
                // BEEP AWAL ADZAN
                // ==========================================

                if (
                    !countdownState.azanBeepPlayed
                ) {


                    playStartAzan();


                    countdownState.azanBeepPlayed =
                        true;


                    saveCountdownState();

                }


            }


            const diff =

                azanEnd -
                nowMs;


            $("#statusSholat")
                .html(
                    "Adzan " +
                    currentPrayer.name
                );


            $("#Nextprayer")
                .html(
                    currentPrayer.name
                );


            $("#NextPrayerTime")
                .html(

                    currentPrayer.time

                        .toLocaleTimeString(

                            "id-ID",

                            {

                                hour:
                                    "2-digit",

                                minute:
                                    "2-digit"

                            }

                        )

                        .replace(
                            ".",
                            ":"
                        )

                        +
                        " WIB"

                )

                .show();


            $("#countdown")
                .html(
                    formatCountdown(diff)
                )
                .show();


            return;

        }


        // ====================================================
        // SETELAH ADZAN → IQOMAH
        // ====================================================

        if (

            nowMs >=
            azanEnd &&

            countdownState.mode ===
            "azan"

        ) {


            const menitIqomah =

                jedaIqomah(
                    currentPrayer.name
                );


            const iqomahEnd =

                prayerTime +

                menitIqomah *
                60000;


            // ================================================
            // MASIH DALAM PERIODE IQOMAH
            // ================================================

            if (

                nowMs <
                iqomahEnd &&

                menitIqomah >
                0

            ) {


                setCountdownState(

                    "iqomah",

                    currentPrayer.name,

                    prayerTime,

                    iqomahEnd,

                    false

                );


                return;

            }


            // ================================================
            // IQOMAH SUDAH LEWAT
            // LANGSUNG JAMAAH
            // ================================================

            const durasi =

                durasiJamaah(
                    currentPrayer.name
                );


            if (
                durasi > 0
            ) {


                const jamaahEnd =

                    nowMs +

                    durasi *
                    60000;


                setCountdownState(

                    "jamaah",

                    currentPrayer.name,

                    nowMs,

                    jamaahEnd,

                    false

                );


                return;

            }


            clearCountdownState();

        }

    }


    // ========================================================
    // 5. MENUJU SHOLAT BERIKUTNYA
    // ========================================================

    const nextPrayer =
        getNextPrayerTime();


    if (nextPrayer) {


        const diff =

            nextPrayer.time.getTime() -
            nowMs;


        $("#statusSholat")
            .html(
                "Azan dalam waktu"
            );


        $("#Nextprayer")
            .html(
                nextPrayer.name
            );


        $("#NextPrayerTime")
            .html(

                nextPrayer.time

                    .toLocaleTimeString(

                        "id-ID",

                        {

                            hour:
                                "2-digit",

                            minute:
                                "2-digit"

                        }

                    )

                    .replace(
                        ".",
                        ":"
                    )

                    +
                    " WIB"

            )

            .show();


        $("#countdown")
            .html(

                "- " +
                formatCountdown(diff)

            )

            .show();


        return;

    }


    // ========================================================
    // 6. SETELAH ISYA
    // ========================================================

    clearCountdownState();


    $("#Nextprayer")
        .html("-");


    $("#countdown")
        .html(
            "00 : 00 : 00"
        );


    $("#statusSholat")
        .html(
            "Waktu terbaik untuk ibadah sunnah<br>" +
            "yang dikerjakan pada malam hari"
        );

}


// ============================================================
// UPDATE SETIAP DETIK
// ============================================================

setInterval(

    updateCountdown,

    1000

);


// ============================================================
// SINKRONISASI JEDA IQOMAH
// ============================================================

function syncJeda() {


    fetch(
        "https://masarmuttaqi.github.io/masjid-info/src/json/jeda_iqomah.json"
    )

        .then(
            response =>
                response.json()
        )

        .then(
            data => {

                jeda =
                    data;


                console.log(
                    "✅ Data jeda diperbarui:",
                    jeda
                );


                updateCountdown();

            }

        )

        .catch(
            err =>
                console.error(
                    "Gagal mengambil data jeda:",
                    err
                )
        );

}


// ============================================================
// SYNC JEDA SETIAP 30 DETIK
// ============================================================

setInterval(

    syncJeda,

    30000

);


// ============================================================
// INIT
// ============================================================

window.addEventListener(
    "load",
    function () {
        // Init audio
        initAudio();
        // Load data jeda
        syncJeda();

        // Restore cache
        restoreCountdownState();


        // Update pertama
        updateCountdown();

    }
);
