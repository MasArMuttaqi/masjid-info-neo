/**
 * ============================================================
 * MOMENT-HIJRI + KOREKSI RUKYAH
 * ============================================================
 *
 * Dependency:
 *
 * <script src="https://cdn.jsdelivr.net/npm/moment@2.30.1/moment.min.js"></script>
 * <script src="https://cdn.jsdelivr.net/npm/moment-hijri@3.0.0/moment-hijri.min.js"></script>
 * Format JSON:
 *
 * {
 *     "1447-01": "2025-06-26",
 *     "1447-02": "2025-07-26",
 *     "1447-03": "2025-08-25",
 *     "1447-09": "2026-02-18",
 *     "1447-10": "2026-03-21",
 *     "1447-11": "2026-04-19",
 *     "1447-12": "2026-05-18",
 *     "1448-01": "2026-06-17",
 *     "1448-02": "2026-07-16"
 * }
 */


/**
 * ============================================================
 * VARIABEL GLOBAL
 * ============================================================
 */

// Menyimpan data koreksi rukyah
let rukyahCorrection = {};

// Status apakah JSON koreksi sudah selesai dimuat
let rukyahCorrectionReady = false;


/**
 * ============================================================
 * URL JSON KOREKSI RUKYAH
 * ============================================================
 */

const FILE_JSON_KOREKSI_RUKYAH = "https://masarmuttaqi.github.io/almanak/data/koreksirukyah.json";


/**
 * ============================================================
 * LOAD JSON KOREKSI RUKYAH
 * ============================================================
 */

function loadKoreksiRukyah() {

    return fetch(FILE_JSON_KOREKSI_RUKYAH)

        .then(response => {

            if (!response.ok) {

                throw new Error(
                    `HTTP Error ${response.status}`
                );
            }

            return response.json();
        })

        .then(data => {

            // Simpan JSON ke variabel global
            rukyahCorrection = data;

            // Tandai sudah siap
            rukyahCorrectionReady = true;

            //console.log("Koreksi rukyah berhasil dimuat:",rukyahCorrection);

            return rukyahCorrection;
        })

        .catch(error => {

            console.error(
                "Gagal mengambil koreksi rukyah:",
                error
            );

            // Jika gagal, gunakan objek kosong
            rukyahCorrection = {};

            rukyahCorrectionReady = true;

            return {};
        });
}


/**
 * ============================================================
 * FORMAT TANGGAL MASEHI
 * ============================================================
 *
 * Input:
 * Date object
 *
 * Output:
 * YYYY-MM-DD
 * ============================================================
 */

function formatDateISO(date) {

    const year =
        date.getFullYear();

    const month =
        String(
            date.getMonth() + 1
        ).padStart(2, "0");

    const day =
        String(
            date.getDate()
        ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}


/**
 * ============================================================
 * PARSE TANGGAL YYYY-MM-DD
 * ============================================================
 *
 * Menggunakan local time untuk menghindari
 * masalah timezone UTC.
 * ============================================================
 */

function parseDateLocal(dateString) {

    const [
        year,
        month,
        day
    ] = dateString
        .split("-")
        .map(Number);

    return new Date(
        year,
        month - 1,
        day
    );
}


/**
 * ============================================================
 * SELISIH HARI
 * ============================================================
 */

function selisihHari(
    tanggalAwal,
    tanggalAkhir
) {

    const awal =
        parseDateLocal(tanggalAwal);

    const akhir =
        parseDateLocal(tanggalAkhir);

    const MS_PER_DAY =
        24 * 60 * 60 * 1000;

    return Math.round(
        (
            akhir.getTime() -
            awal.getTime()
        ) / MS_PER_DAY
    );
}


/**
 * ============================================================
 * TAMBAH HARI
 * ============================================================
 */

function tambahHari(
    tanggal,
    jumlahHari
) {

    const date =
        parseDateLocal(tanggal);

    date.setDate(
        date.getDate() + jumlahHari
    );

    return formatDateISO(date);
}


/**
 * ============================================================
 * MENCARI KOREKSI RUKYAH UNTUK TANGGAL HIJRIAH
 * ============================================================
 *
 * Contoh:
 *
 * Hijriah:
 * 1448-02
 *
 * Akan mencari:
 *
 * rukyahCorrection["1448-02"]
 *
 * ============================================================
 */

function getTanggalAwalKoreksi(
    tahunHijriah,
    bulanHijriah
) {

    const key =
        `${tahunHijriah}-${String(
            bulanHijriah
        ).padStart(2, "0")}`;


    return rukyahCorrection[key] || null;
}


/**
 * ============================================================
 * KONVERSI MASEHI → HIJRIAH DENGAN KOREKSI RUKYAH
 * ============================================================
 *
 * @param tanggalMasehi
 * Format:
 * YYYY-MM-DD
 *
 * @returns
 * {
 *   tanggal: 13,
 *   bulan: 2,
 *   tahun: 1448,
 *   namaBulan: "Safar",
 *   tanggalAwal: "2026-07-16",
 *   koreksi: true
 * }
 *
 * ============================================================
 */

function convertToHijriWithRukyah(
    tanggalMasehi
) {

    if (!rukyahCorrectionReady) {

        console.warn(
            "Data koreksi rukyah belum selesai dimuat."
        );

        return null;
    }


    /**
     * ========================================================
     * 1. KONVERSI STANDAR MOMENT-HIJRI
     * ========================================================
     */

    const m =
        moment(tanggalMasehi);


    const hijri =
        m.format("iYYYY-iMM-iDD");


    const [
        tahunHijri,
        bulanHijri,
        tanggalHijri
    ] = hijri
        .split("-")
        .map(Number);


    /**
     * ========================================================
     * 2. CEK APAKAH BULAN INI MEMILIKI KOREKSI RUKYAH
     * ========================================================
     */

    const tanggalAwalKoreksi =
        getTanggalAwalKoreksi(
            tahunHijri,
            bulanHijri
        );


    /**
     * ========================================================
     * 3. JIKA ADA KOREKSI
     * ========================================================
     */

    if (tanggalAwalKoreksi) {

        const selisih =
            selisihHari(
                tanggalAwalKoreksi,
                tanggalMasehi
            );


        // Jika tanggal sebelum awal bulan koreksi,
        // jangan gunakan koreksi ini
        if (selisih >= 0) {

            return {

                tanggal:
                    selisih + 1,

                bulan:
                    bulanHijri,

                tahun:
                    tahunHijri,

                namaBulan:
                    m.format("iMMMM"),

                tanggalAwal:
                    tanggalAwalKoreksi,

                koreksi:
                    true,

                key:
                    `${tahunHijri}-${String(
                        bulanHijri
                    ).padStart(2, "0")}`
            };
        }
    }


    /**
     * ========================================================
     * 4. JIKA TIDAK ADA KOREKSI
     *
     * Gunakan hasil standar moment-hijri
     * ========================================================
     */

    return {

        tanggal:
            tanggalHijri,

        bulan:
            bulanHijri,

        tahun:
            tahunHijri,

        namaBulan:
            m.format("iMMMM"),

        tanggalAwal:
            null,

        koreksi:
            false,

        key:
            `${tahunHijri}-${String(
                bulanHijri
            ).padStart(2, "0")}`
    };
}


/**
 * ============================================================
 * FUNGSI FORMAT OUTPUT
 * ============================================================
 */
const namaBulanHijriah = {
    "محرم": "Muharam",
    "صفر": "Safar",
    "ربيع الأول": "Rabiul Awal",
    "ربيع الثاني": "Rabiul Akhir",
    "جمادى الأولى": "Jumadil Awal",
    "جمادى الثانية": "Jumadil Akhir",
    "رجب": "Rajab",
    "شعبان": "Syakban",
    "رمضان": "Ramadan",
    "شوال": "Syawal",
    "ذو القعدة": "Zulkaidah",
    "ذو الحجة": "Zulhijah"
};

function formatOutputHijri(hasil) {

    if (!hasil) {
        return "-";
    }

    const namaBulan =
        namaBulanHijriah[hasil.namaBulan] ||
        hasil.namaBulan;

    return `${hasil.tanggal} ${namaBulan} ${hasil.tahun}`;
}


/**
 * ============================================================
 * INISIALISASI
 * ============================================================
 *
 * Jalankan sekali ketika halaman siap.
 * ============================================================
 */

$(document).ready(function() {

    loadKoreksiRukyah()

        .then(function() {

            //console.log("Sistem koreksi rukyah siap digunakan.");


            /**
             * ================================================
             * CONTOH
             * ================================================
             */

            const tanggalHariIni =
                moment().format("YYYY-MM-DD");


            const hasil =
                convertToHijriWithRukyah(
                    tanggalHariIni
                );


            //console.log("Tanggal Masehi:",tanggalHariIni);
            //console.log("Hasil Hijriah:",hasil);
            //console.log("Output:",formatOutputHijri(hasil));

        });

});