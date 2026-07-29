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

const AZAN_DURASI = 2;                 // menit
const BEEP_DURASI = 3000;              // 3 detik

const KHUTBAH_MULAI_SEBELUM = 10;      // menit sebelum Zuhur
const KHUTBAH_TOTAL = 90;              // total khutbah + sholat Jumat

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

    // Flag audio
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
// INIT AUDIO
// ============================================================

function initAudio() {

    if (!audioStartAzan) {

        audioStartAzan = new Audio(
            "https://masarmuttaqi.github.io/masjid-info/src/audio/beep-alarm-366507.mp3"
        );

        audioStartAzan.preload = "auto";

    }


    if (!audioEndIqomah) {

        audioEndIqomah = new Audio(
            "https://masarmuttaqi.github.io/masjid-info/src/audio/beep-alarm-366507.mp3"
        );

        audioEndIqomah.preload = "auto";

    }

}


// ============================================================
// UNLOCK AUDIO
// ============================================================

function unlockAudio() {

    // Pastikan audio sudah dibuat
    initAudio();


    if (audioUnlocked) {
        return;
    }


    // Gunakan audioStartAzan untuk unlock
    audioStartAzan.currentTime = 0;


    audioStartAzan
        .play()
        .then(() => {

            audioStartAzan.pause();

            audioStartAzan.currentTime = 0;

            audioUnlocked = true;

            console.log(
                "🔓 Audio berhasil di-unlock"
            );

        })
        .catch(err => {

            console.warn(
                "⚠️ Gagal unlock audio:",
                err
            );

        });

}


// ============================================================
// EVENT UNLOCK AUDIO
// ============================================================

document.addEventListener(
    "click",
    unlockAudio,
    {
        once: true
    }
);


document.addEventListener(
    "touchstart",
    unlockAudio,
    {
        once: true
    }
);


window.addEventListener(
    "load",
    initAudio
);


// ============================================================
// PLAY BEEP
// DURASI MAKSIMAL 3 DETIK
// ============================================================

function playBeep(audio, label) {

    if (!audioUnlocked) {

        console.warn(
            "⚠️ Audio belum di-unlock:",
            label
        );

        return;

    }


    if (!audio) {

        console.warn(
            "⚠️ Audio tidak tersedia:",
            label
        );

        return;

    }


    // Pastikan audio berhenti
    audio.pause();

    audio.currentTime = 0;


    // Mainkan audio
    const playPromise =
        audio.play();


    if (playPromise !== undefined) {

        playPromise
            .then(() => {

                console.log(
                    "🔊 Play beep:",
                    label
                );


                // Stop otomatis setelah 3 detik
                setTimeout(() => {

                    audio.pause();

                    audio.currentTime = 0;

                }, BEEP_DURASI);

            })
            .catch(err => {

                console.warn(
                    "⚠️ Gagal memutar beep:",
                    label,
                    err
                );

            });

    }

}


// ============================================================
// BEEP AWAL ADZAN
// ============================================================

function playStartAzan() {

    playBeep(
        audioStartAzan,
        "Awal Adzan"
    );

}


// ============================================================
// BEEP AKHIR IQOMAH
// ============================================================

function playEndIqomah() {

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

.then(response =>
    response.json()
)

.then(data => {

    const dataHariIni =
        data.find(
            item =>
                item.TANGGAL === today_date
        );


    statusJadwal =
        !!dataHariIni;


    if (!dataHariIni) {

        console.warn(
            "Jadwal sholat hari ini tidak ditemukan"
        );

        return;

    }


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


    // Mapping key menjadi lowercase
    jadwal =
        Object.fromEntries(

            urutanSholat

                .filter(
                    key =>
                        dataHariIni[key] !== undefined
                )

                .map(
                    key => [

                        key.toLowerCase(),

                        dataHariIni[key]

                    ]
                )

        );


    renderJadwal();


    restoreCountdownState();


    updateCountdown();

})

.catch(err => {

    console.error(
        "Gagal mengambil jadwal sholat:",
        err
    );

});


// ============================================================
// URUTAN SHOLAT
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
        let i = prayers.length - 1;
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

    const now =
        new Date();


    const prayers =
        getPrayerTimes();


    return prayers.find(
        p =>
            now < p.time
    ) || null;

}


// ============================================================
// NORMALISASI NAMA SHOLAT
// Agar Subuh / SUBUH / subuh tetap cocok
// ============================================================

function normalizePrayerName(value) {

    if (!value) {
        return "";
    }


    return String(value)
        .trim()
        .toLowerCase();

}


// ============================================================
// JEDA IQOMAH
// ============================================================

function jedaIqomah(target) {

    const targetNormal =
        normalizePrayerName(target);


    const hasil =
        jeda.find(
            item =>
                normalizePrayerName(
                    item.jeda_iqomah
                ) === targetNormal
        );


    return hasil
        ? Number(hasil.menit) || 0
        : 0;

}


// ============================================================
// DURASI JAMAAH
// ============================================================

function durasiJamaah(target) {

    const targetNormal =
        normalizePrayerName(target);


    const hasil =
        jeda.find(
            item =>
                normalizePrayerName(
                    item.jeda_iqomah
                ) === targetNormal
        );


    return hasil
        ? Number(hasil.jamaah) || 0
        : 0;

}


// ============================================================
// CACHE COUNTDOWN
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
// RESTORE CACHE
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


        // Cache hanya berlaku hari ini
        if (
            data.date !==
            today_date
        ) {

            clearCountdownState();

            return false;

        }


        // Jika fase sudah selesai
        // jangan langsung hapus di sini.
        // updateCountdown yang menentukan transisi.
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


        console.log(
            "🔒 Countdown dipulihkan:",
            countdownState
        );


        return true;

    }

    catch (error) {

        console.warn(
            "Gagal restore countdown:",
            error
        );


        clearCountdownState();


        return false;

    }

}


// ============================================================
// CLEAR CACHE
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
// SET STATE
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

            mode === "azan",


        iqomahBeepPlayed:

            false

    };


    saveCountdownState();

}


// ============================================================
// FORMAT COUNTDOWN
// ============================================================

function formatCountdown(diff) {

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
            totalSeconds / 3600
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
            .padStart(2, "0"),


        String(minutes)
            .padStart(2, "0"),


        String(seconds)
            .padStart(2, "0")

    ].join(" : ");

}


// ============================================================
// UPDATE COUNTDOWN UTAMA
// ============================================================

function updateCountdown() {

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


    if (!prayers.length) {

        return;

    }


    // ========================================================
    // 1. STATE AKTIF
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
    // 2. STATE SELESAI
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
                    (
                        menitIqomah *
                        60000
                    );


                if (

                    menitIqomah > 0 &&

                    nowMs <
                    iqomahEnd

                ) {

                    // State IQOMAH
                    setCountdownState(

                        "iqomah",

                        prayer.name,

                        prayer.time.getTime(),

                        iqomahEnd,

                        false

                    );


                    return;

                }


                // Jika jeda iqomah sudah habis
                // langsung masuk jamaah

                const durasi =
                    durasiJamaah(
                        prayer.name
                    );


                if (
                    durasi > 0
                ) {

                    const jamaahEnd =
                        nowMs +
                        (
                            durasi *
                            60000
                        );


                    setCountdownState(

                        "jamaah",

                        prayer.name,

                        nowMs,

                        jamaahEnd,

                        false

                    );


                    return;

                }


                clearCountdownState();

            }

        }


        // ====================================================
        // IQOMAH SELESAI → JAMAAH
        // ====================================================

        else if (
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

                const durasi =
                    durasiJamaah(
                        prayer.name
                    );


                // --------------------------------------------
                // BEEP AKHIR IQOMAH
                // --------------------------------------------

                if (
                    !countdownState.iqomahBeepPlayed
                ) {

                    // Tandai dahulu
                    // agar tidak diputar ulang

                    countdownState.iqomahBeepPlayed =
                        true;


                    saveCountdownState();


                    playEndIqomah();

                }


                // --------------------------------------------
                // MASUK JAMAAH
                // --------------------------------------------

                if (
                    durasi > 0
                ) {

                    const jamaahStart =
                        nowMs;


                    const jamaahEnd =
                        jamaahStart +
                        (
                            durasi *
                            60000
                        );


                    setCountdownState(

                        "jamaah",

                        prayer.name,

                        jamaahStart,

                        jamaahEnd,

                        false

                    );


                    // Render langsung

                    $("#statusSholat")
                        .html(
                            "Sholat " +
                            prayer.name +
                            " berjamaah"
                        );


                    $("#Nextprayer")
                        .html(
                            prayer.name
                        );


                    $("#countdown")
                        .html(
                            formatCountdown(
                                jamaahEnd -
                                nowMs
                            )
                        )
                        .show();


                    return;

                }


                // Tidak ada durasi jamaah

                clearCountdownState();

                return;

            }

        }


        // ====================================================
        // JAMAAH SELESAI
        // ====================================================

        else if (
            mode ===
            "jamaah"
        ) {

            clearCountdownState();

            // Setelah clear,
            // lanjutkan proses mencari next prayer

        }

    }


    // ========================================================
    // 3. KHUSUS JUMAT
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
                (
                    KHUTBAH_MULAI_SEBELUM *
                    60000
                );


            const selesaiJumat =
                mulaiKhutbah +
                (
                    KHUTBAH_TOTAL *
                    60000
                );


            if (

                nowMs >=
                mulaiKhutbah &&

                nowMs <
                selesaiJumat

            ) {

                setCountdownState(

                    "jumatan",

                    "Zuhur",

                    mulaiKhutbah,

                    selesaiJumat,

                    true

                );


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
    // 4. CURRENT PRAYER
    // ========================================================

    const currentPrayer =
        getCurrentPrayerTime();


    if (currentPrayer) {

        const prayerTime =
            currentPrayer.time.getTime();


        const azanEnd =
            prayerTime +
            (
                AZAN_DURASI *
                60000
            );


        // ====================================================
        // WAKTU ADZAN
        // ====================================================

        if (

            nowMs >=
            prayerTime &&

            nowMs <
            azanEnd

        ) {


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


                // BEEP HANYA SEKALI

                if (
                    !countdownState.azanBeepPlayed
                ) {

                    countdownState.azanBeepPlayed =
                        true;


                    saveCountdownState();


                    playStartAzan();

                }


                return;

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


            $("#countdown")
                .html(
                    formatCountdown(diff)
                )
                .show();


            return;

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
                    ) +

                " WIB"

            )

            .show();


        $("#countdown")
            .html(

                "- " +

                formatCountdown(
                    diff
                )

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
        "https://masarmuttaqi.github.io/masjid-info-neo/jeda_iqomah.json"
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


setInterval(

    syncJeda,

    30000

);


// ============================================================
// INIT
// ============================================================

window.addEventListener(

    "load",

    () => {

        initAudio();

        syncJeda();

        restoreCountdownState();

        updateCountdown();

    }

);