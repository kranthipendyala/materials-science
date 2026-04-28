import type { Metadata } from 'next';
import PageBanner from '@/components/PageBanner';
import PageJsonLd from '@/components/PageJsonLd';
import { getConferenceData } from '@/lib/cms';
import { buildMetadata } from '@/lib/seo';

export async function generateMetadata(): Promise<Metadata> {
  const conf = await getConferenceData().catch(() => null);
  return buildMetadata({
    title: 'Registration / Payment',
    description: 'Complete your conference registration payment.',
    canonical: '/payment',
    robots: 'noindex, nofollow',
    schemaCode: conf?.schema_code,
  });
}

export default function PaymentPage() {
  return (
    <>
      <PageBanner
        title="Registration/ Payment"
        breadcrumbs={[
          { label: 'Home', href: '/' },
          { label: 'Registration/ Payment' },
        ]}
      />

      <section className="p-0">
        <div className="container p-t-20">
          <div className="order-box m-b-40">
            <p className="alert-warning p-20"> Your registration has been filed for USD 739.00. Please check the details of the payment below.</p>

            <div className="row">
              <div className="col-md-8">
                <div className="table-responsive">
                  <table className="table table-bordered">
                    <thead>
                      <tr>
                        <th className="r-detailes" colSpan={2}>Registration Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Name:</td>
                        <td><span className="amount">Dr. test</span></td>
                      </tr>
                      <tr>
                        <td>Email:</td>
                        <td><span className="amount">test@gmail.com</span></td>
                      </tr>
                      <tr>
                        <td>Phone:</td>
                        <td><span className="amount">0147896523</span></td>
                      </tr>
                      <tr>
                        <td>Country:</td>
                        <td><span className="amount">Bahrain</span></td>
                      </tr>
                      <tr>
                        <td>Registration Type:</td>
                        <td><span className="amount">Presenter (In-Person)</span></td>
                      </tr>
                      <tr>
                        <td>Registration Price:</td>
                        <td><span className="amount">$739.00</span></td>
                      </tr>
                      <tr>
                        <td>Participants:</td>
                        <td><span className="amount">1</span></td>
                      </tr>
                      <tr style={{ backgroundColor: '#ddd' }}>
                        <td>Total Registration Price:</td>
                        <td><span className="amount">$739.00</span></td>
                      </tr>
                      <tr>
                        <td>Total Price</td>
                        <td><span className="amount color lead">$739.00</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="col-md-4">
                <div className="hidden-xs m-l-60">
                  <div className="secureimageBox">
                    <img src="/images/ssl-secure-placeholder.svg" className="img-responsive" alt="SSL Secure" />
                  </div>
                  <div className="secureimageBox">
                    <img src="/images/payment-icons-placeholder.svg" className="img-responsive" width={260} alt="Payment Icons" />
                  </div>
                  <div className="secureimageBox">
                    <img src="/images/stripe-placeholder.svg" className="img-responsive" width={260} alt="Stripe Payment" />
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Options */}
            <div className="row border-bottom p-b-20">
              <div className="col-md-8">
                <div className="pay-option-heading">
                  Payment Options
                </div>

                <div className="row center">
                  <div className="col-md-12">
                    <div className="col-md-5 col-xs-12 border m-w-290">
                      <div className="pay_opt_h">
                        <h3> Pay with PayPal</h3>
                      </div>
                      <h4 className="r-text"> Please select any of the below options to complete the payment. </h4>
                      <div id="paypal-button-container">
                        {/* PayPal button placeholder */}
                        <button type="button" className="btn btn-warning" style={{ width: '100%', marginBottom: '10px' }}>
                          <span style={{ display: 'block', minHeight: '30px', lineHeight: '30px' }}>Pay with PayPal</span>
                        </button>
                      </div>
                    </div>

                    <div className="col-md-2">
                      <div className="or text-center"> (OR) </div>
                    </div>

                    <div className="col-md-5 col-xs-12 border m-h">
                      <div className="pay_opt_h">
                        <h3> Pay with Stripe</h3>
                      </div>
                      <h4 className="r-text"> Please select the below option to complete the payment.</h4>
                      <div className="text-center m-t-10">
                        <button type="button" className="btn btn-primary" style={{ visibility: 'visible' }}>
                          <span style={{ display: 'block', minHeight: '30px', lineHeight: '30px' }}>Pay with Card</span>
                        </button>
                        <div className="power_sripe">
                          <img src="/images/powered-by-stripe-placeholder.svg" alt="stripe" />
                        </div>
                      </div>
                    </div>

                    <div className="col-md-2 hidden-xs">
                    </div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <section className="p-t-0 p-b-0">
        <div className="container">
          <div className="col-md-12 thanks-text">
            <h4>Thank you for your interest towards our magnus group conferences.</h4>
            <ul className="list-icon list-icon-arrow m-b-10">
              <li className="text-small-1"> If you are facing problem while making payment, please delete your browser cookies and try again.</li>
              <li className="text-small-1"> This site may not support Internet Explorer.</li>
            </ul>
            <p className="text-small-1 m-b-10"><span className="error">Note:</span> If the payment is processed through Credit/Debit Card, The Card statement will be shown on the name of Magnus Group.</p>
          </div>
        </div>
      </section>
      <PageJsonLd pathname="/payment" title="Registration / Payment" breadcrumbTitle="Registration / Payment" />
    </>
  );
}
