// ============================================================
// GLOBAL
// ============================================================

let jadwal = {};
let jeda = [];
let statusJadwal = false;

const today_date = new Date().toISOString().split("T")[0];


// ============================================================
// KONFIGURASI COUNTDOWN
// ============================================================

const AZAN_DURASI = 2;                 // Durasi fase Adzan = 2 menit
const BEEP_DURASI = 10;                // Beep dimainkan maksimal 10 detik

const KHUTBAH_MULAI_SEBELUM = 10;      // Khutbah mulai 10 menit sebelum Zuhur
const KHUTBAH_TOTAL = 90;              // Total khutbah + sholat Jumat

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
    isJumat: false
};


// ============================================================
// AUDIO GLOBAL
// ============================================================

let audioBeep = null;

let audioUnlocked = false;

let pendingBeep = null;

let beepTimer = null;


// ============================================================
// FLAG AGAR BEEP TIDAK BERULANG
// ============================================================

let azanBeepPlayed = false;

let iqomahBeepPlayed = false;


// ============================================================
// INIT AUDIO
// ============================================================

function initAudio() {

    if (audioBeep) {
        return;
    }

    audioBeep = new Audio(
        "https://masarmuttaqi.github.io/masjid-info/src/audio/beep-alarm-366507.mp3"
    );

    audioBeep.preload = "auto";

    audioBeep.volume = 1.0;

    console.log("🔊 Audio siap diinisialisasi");
}


// ============================================================
// UNLOCK AUDIO
// ============================================================

function unlockAudio() {

    if (!audioBeep) {
        initAudio();
    }

    if (audioUnlocked) {

        // Jika sebelumnya ada beep yang tertunda
        if (pendingBeep) {

            const type = pendingBeep;

            pendingBeep = null;

            playBeep(type);
        }

        return;
    }


    // ========================================================
    // Unlock audio menggunakan interaksi pengguna
    // ========================================================

    const promise = audioBeep.play();

    if (!promise) {

        audioBeep.pause();

        audioBeep.currentTime = 0;

        audioUnlocked = true;

        console.log("🔓 Audio berhasil di-unlock");

        return;
    }


    promise
        .then(() => {

            audioBeep.pause();

            audioBeep.currentTime = 0;

            audioUnlocked = true;

            console.log(
                "🔓 Audio berhasil di-unlock"
            );


            // =================================================
            // Jika Adzan sudah dimulai sebelum user klik
            // =================================================

            if (pendingBeep) {

                const type = pendingBeep;

                pendingBeep = null;

                setTimeout(() => {

                    playBeep(type);

                }, 100);
            }

        })
        .catch(err => {

            console.warn(
                "⚠️ Audio belum dapat di-unlock:",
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
    { passive: true }
);

document.addEventListener(
    "touchstart",
    unlockAudio,
    { passive: true }
);

document.addEventListener(
    "keydown",
    unlockAudio,
    { passive: true }
);

window.addEventListener(
    "load",
    initAudio
);


// ============================================================
// PLAY BEEP
// ============================================================

function playBeep(type) {

    if (!audioBeep) {

        initAudio();
    }


    // ========================================================
    // AUDIO BELUM DI-UNLOCK
    // ========================================================

    if (!audioUnlocked) {

        console.warn(
            "⚠️ Audio belum di-unlock:",
            type
        );

        // Simpan event beep terakhir
        pendingBeep = type;

        return;
    }


    // ========================================================
    // Hentikan beep sebelumnya
    // ========================================================

    if (beepTimer) {

        clearTimeout(beepTimer);

        beepTimer = null;
    }


    try {

        audioBeep.pause();

        audioBeep.currentTime = 0;

        audioBeep.loop = true;

        const playPromise =
            audioBeep.play();


        if (playPromise) {

            playPromise
                .then(() => {

                    console.log(
                        "🔊 Beep mulai:",
                        type
                    );

                })
                .catch(err => {

                    console.warn(
                        "⚠️ Gagal memainkan beep:",
                        type,
                        err
                    );

                });
        }


        // ====================================================
        // Hentikan beep setelah 10 detik
        // ====================================================

        beepTimer = setTimeout(() => {

            stopBeep();

        }, BEEP_DURASI * 1000);


    } catch (error) {

        console.error(
            "❌ Error play beep:",
            error
        );

    }

}


// ============================================================
// STOP BEEP
// ============================================================

function stopBeep() {

    if (beepTimer) {

        clearTimeout(beepTimer);

        beepTimer = null;
    }


    if (!audioBeep) {
        return;
    }


    audioBeep.pause();

    audioBeep.currentTime = 0;

    audioBeep.loop = false;


    console.log(
        "🔇 Beep dihentikan"
    );
}


// ============================================================
// BEEP AWAL ADZAN
// ============================================================

function playStartAzan() {

    playBeep(
        "Awal Adzan"
    );
}


// ============================================================
// BEEP AKHIR IQOMAH
// ============================================================

function playEndIqomah() {

    playBeep(
        "Akhir Iqomah"
    );
}


// ============================================================
// LOAD JADWAL SHOLAT
// ============================================================

fetch(
    "https://masarmuttaqi.github.io/masjid-info/src/json/JadwalSholat.json"
)

.then(response => {

    if (!response.ok) {

        throw new Error(
            "Gagal mengambil jadwal sholat"
        );

    }

    return response.json();

})

.then(data => {


    // ========================================================
    // CARI DATA HARI INI
    // ========================================================

    const dataHariIni =
        data.find(
            item =>
                item.TANGGAL === today_date
        );


    statusJadwal =
        !!dataHariIni;


    // ========================================================
    // DATA TIDAK DITEMUKAN
    // ========================================================

    if (!dataHariIni) {

        console.warn(
            "⚠️ Jadwal sholat hari ini tidak ditemukan"
        );

        if (
            typeof showPopup === "function"
        ) {

            showPopup(
                "Jadwal sholat hari ini tidak tersedia."
            );

        }

        return;
    }


    // ========================================================
    // URUTAN SHOLAT
    // ========================================================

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


    // ========================================================
    // MAPPING KE LOWERCASE
    // ========================================================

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


    console.log(
        "✅ Jadwal sholat:",
        jadwal
    );


    // ========================================================
    // RENDER JADWAL
    // ========================================================

    if (
        typeof renderJadwal === "function"
    ) {

        renderJadwal();

    }


    // ========================================================
    // RESTORE COUNTDOWN
    // ========================================================

    restoreCountdownState();

    updateCountdown();

})

.catch(err => {

    console.error(
        "❌ Gagal mengambil jadwal sholat:",
        err
    );

});


// ============================================================
// GET PRAYER TIMES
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


                const [h, m] =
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
            now >= prayers[i].time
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
// JEDA IQOMAH
// ============================================================

function jedaIqomah(target) {

    const hasil =
        jeda.find(
            item =>
                item.jeda_iqomah === target
        );


    return hasil
        ? Number(hasil.menit)
        : 0;

}


// ============================================================
// DURASI JAMAAH
// ============================================================

function durasiJamaah(target) {

    const hasil =
        jeda.find(
            item =>
                item.jeda_iqomah === target
        );


    return hasil
        ? Number(hasil.jamaah)
        : 0;

}


// ============================================================
// SAVE STATE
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
// RESTORE STATE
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


        // ====================================================
        // CACHE HARI BERBEDA
        // ====================================================

        if (
            data.date !== today_date
        ) {

            clearCountdownState();

            return false;

        }


        // ====================================================
        // STATE SUDAH SELESAI
        // ====================================================

        if (
            data.endTime &&
            Date.now() >= data.endTime
        ) {

            // Jangan langsung hapus.
            // updateCountdown akan menentukan
            // perpindahan fase berikutnya.

            countdownState = {

                mode:
                    data.mode || "waiting",

                prayer:
                    data.prayer || null,

                startTime:
                    data.startTime || null,

                endTime:
                    data.endTime || null,

                isJumat:
                    data.isJumat === true

            };

            return true;

        }


        countdownState = {

            mode:
                data.mode || "waiting",

            prayer:
                data.prayer || null,

            startTime:
                data.startTime || null,

            endTime:
                data.endTime || null,

            isJumat:
                data.isJumat === true

        };


        console.log(
            "🔒 Countdown dipulihkan:",
            countdownState
        );


        return true;


    } catch (error) {

        console.warn(
            "Gagal restore countdown:",
            error
        );


        clearCountdownState();


        return false;

    }

}


// ============================================================
// CLEAR STATE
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
            false

    };


    azanBeepPlayed =
        false;

    iqomahBeepPlayed =
        false;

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
            isJumat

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
            (totalSeconds % 3600) / 60
        );


    const seconds =
        totalSeconds % 60;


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


    if (
        !prayers.length
    ) {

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
        // AZAN
        // ====================================================

        if (
            countdownState.mode === "azan"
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
            countdownState.mode === "iqomah"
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
            countdownState.mode === "jamaah"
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
            countdownState.mode === "jumatan"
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
        // AZAN SELESAI → IQOMAH
        // ====================================================

        if (
            mode === "azan"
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


                if (
                    menitIqomah > 0 &&
                    nowMs < iqomahEnd
                ) {


                    setCountdownState(

                        "iqomah",

                        prayer.name,

                        prayer.time.getTime(),

                        iqomahEnd,

                        false

                    );


                    iqomahBeepPlayed =
                        false;


                    return;

                }


                // =================================================
                // Jika iqomah = 0
                // langsung jamaah
                // =================================================

                const durasi =
                    durasiJamaah(
                        prayer.name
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

        if (
            mode === "iqomah"
        ) {


            const prayer =
                prayers.find(
                    p =>
                        p.name ===
                        prayerName
                );


            if (prayer) {


                // ==============================================
                // BEEP AKHIR IQOMAH
                // ==============================================

                if (
                    !iqomahBeepPlayed
                ) {

                    iqomahBeepPlayed =
                        true;

                    playEndIqomah();

                }


                const durasi =
                    durasiJamaah(
                        prayer.name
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
        // JAMAAH SELESAI
        // ====================================================

        if (
            mode === "jamaah"
        ) {

            clearCountdownState();

        }


        // ====================================================
        // JUMATAN SELESAI
        // ====================================================

        if (
            mode === "jumatan"
        ) {

            clearCountdownState();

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
    // 4. CARI SHOLAT TERAKHIR
    // ========================================================

    const currentPrayer =
        getCurrentPrayerTime();


    if (
        currentPrayer
    ) {


        const prayerTime =
            currentPrayer.time.getTime();


        const azanEnd =

            prayerTime +

            AZAN_DURASI *
            60000;


        // ====================================================
        // WAKTU ADZAN
        // ====================================================

        if (

            nowMs >=
            prayerTime &&

            nowMs <
            azanEnd

        ) {


            // ================================================
            // BARU MEMULAI ADZAN
            // ================================================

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


                // Reset flag beep
                azanBeepPlayed =
                    false;


                // ============================================
                // BEEP AWAL ADZAN
                // ============================================

                if (
                    !azanBeepPlayed
                ) {

                    azanBeepPlayed =
                        true;

                    playStartAzan();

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


            if (

                menitIqomah > 0 &&

                nowMs <
                iqomahEnd

            ) {


                setCountdownState(

                    "iqomah",

                    currentPrayer.name,

                    prayerTime,

                    iqomahEnd,

                    false

                );


                iqomahBeepPlayed =
                    false;


                return;

            }


            // =================================================
            // LANGSUNG JAMAAH
            // =================================================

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


    if (
        nextPrayer
    ) {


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
